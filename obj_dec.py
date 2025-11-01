import cv2
import torch
from transformers import BlipProcessor, BlipForConditionalGeneration
from gtts import gTTS
import tempfile
import os
import time
import threading

# Device setup
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# Load BLIP model
print("🔄 Loading BLIP-2...")
processor = BlipProcessor.from_pretrained("SSalesforce/blip2-opt-2.7b")
model = BlipForConditionalGeneration.from_pretrained("Salesforce/blip2-opt-2.7b").to(device)
print("✅ Model loaded.")

# Speak using gTTS (non-blocking)
def speak_async(text):
    def run():
        with tempfile.NamedTemporaryFile(delete=False, suffix=".mp3") as fp:
            tts = gTTS(text=text, lang='en')
            tts.save(fp.name)
            if os.name == "nt":  # Windows
                os.system(f'start /min wmplayer "{fp.name}"')
            else:  # Linux or Mac
                os.system(f'mpg123 "{fp.name}"')
    threading.Thread(target=run, daemon=True).start()

# Initialize webcam
cap = cv2.VideoCapture(0)
if not cap.isOpened():
    raise SystemExit("❌ Cannot open camera")

print("📷 Running. Press 'q' to quit.")
last_caption = ""
last_spoken_time = 0
interval = 7  # seconds

while True:
    ret, frame = cap.read()
    if not ret:
        break

    # Run captioning every interval seconds
    now = time.time()
    if now - last_spoken_time > interval:
        # Convert BGR to RGB
        image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        inputs = processor(images=image_rgb, return_tensors="pt").to(device)

        # Generate caption
        with torch.no_grad():
            generated_ids = model.generate(
            **inputs,
            max_new_tokens=50,
            num_beams=3,             # improves quality a bit
            temperature=1.0,         # 0.7–1.0 = balanced
            repetition_penalty=1.1   # avoid phrases like "a man a man a man"
         )

            caption = processor.decode(generated_ids[0], skip_special_tokens=True)
            print("🧠 Caption:", caption)

        # Speak if caption changed
        if caption != last_caption:
            speak_async("I see " + caption)
            last_caption = caption

        last_spoken_time = now

    # Show caption on screen
    cv2.putText(frame, last_caption, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
    cv2.imshow("BLIP-2 Visual Description", frame)

    # Exit on 'q'
    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()
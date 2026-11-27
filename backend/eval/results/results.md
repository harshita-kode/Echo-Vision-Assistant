# BLIP captioning on COCO val2017 (500 images)

| model | beams | prompt | BLEU-1 | BLEU-4 | ROUGE-L | CIDEr | CIDEr (raw) | ms/image | device |
|---|---|---|---|---|---|---|---|---|---|
| base | 1 | - | 0.674 | 0.286 | 0.524 | 1.026 | 1.026 | 44 | cuda |
| base | 1 | a picture of | 0.481 | 0.182 | 0.416 | 0.786 | 0.786 | 38 | cuda |
| base | 3 | - | 0.728 | 0.375 | 0.562 | 1.244 | 1.244 | 60 | cuda |
| base | 3 | a picture of | 0.624 | 0.318 | 0.544 | 1.105 | 1.105 | 56 | cuda |
| base | 5 | - | 0.737 | 0.381 | 0.562 | 1.251 | 1.251 | 75 | cuda |
| base | 5 | a picture of | 0.643 | 0.34 | 0.554 | 1.142 | 1.142 | 68 | cuda |
| large | 1 | - | 0.725 | 0.268 | 0.503 | 1.155 | 1.089 | 78 | cuda |
| large | 1 | a picture of | 0.753 | 0.315 | 0.537 | 1.231 | 1.231 | 74 | cuda |
| large | 3 | - | 0.779 | 0.381 | 0.594 | 1.443 | 1.291 | 99 | cuda |
| large | 3 | a picture of | 0.806 | 0.428 | 0.626 | 1.507 | 1.507 | 94 | cuda |
| large | 5 | - | 0.764 | 0.369 | 0.589 | 1.401 | 1.226 | 116 | cuda |
| large | 5 | a picture of | 0.79 | 0.416 | 0.618 | 1.485 | 1.485 | 109 | cuda |

Best setup: **large**, 3 beams, prompt `a picture of`.

## Best captions

| image | BLIP | a human wrote | CIDEr |
|---|---|---|---|
| 7088 | A little girl holding an umbrella in the rain | A little girl is holding an umbrella on a wet day. | 5.00 |
| 40083 | Two men sitting under an umbrella on a sidewalk | A couple of people sitting under an umbrella. | 4.64 |
| 10363 | A cat standing on the hood of a car | A gray cat standing on top of a black car. | 4.56 |
| 33759 | A young boy swinging a baseball bat at a ball | A boy swinging a baseball bat at a game. | 4.50 |
| 23272 | A cat sitting on the hood of a car | A Calico cat laying on the hood of a Mercedes. | 4.48 |

## Worst captions

| image | BLIP | a human wrote | CIDEr |
|---|---|---|---|
| 3934 | A group of people standing around a living room | A young girl in the foreground and a woman in a bridal dress and other adults in the background. | 0.00 |
| 47828 | A group of people standing on a sidewalk next to a body of water | A blue lighted bridge over water at night. | 0.05 |
| 19402 | A woman in a black jacket and a man in a black jacket | A COUPLE WEARING HEAVY COATS LAUGHING WHILE EATING PIZZA. | 0.08 |
| 19786 | A man holding a nintendo wii game controller | One person standing and another bending over in the foreground. | 0.11 |
| 34257 | A bunch of carrots sitting on top of a table | A market display case filled with different colored vegetables. | 0.12 |

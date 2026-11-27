from eval.metrics import score, tokenize


def test_tokenize():
    assert tokenize("A Dog, on the sofa.") == "a dog on the sofa"


def test_better_caption_scores_higher():
    refs = {
        1: ["a dog sitting on a sofa", "a brown dog on a couch"],
        2: ["a red bus driving down a street", "a bus on a city road"],
    }
    good, per_image = score(refs, {1: "a dog sitting on a couch", 2: "a red bus on a street"})
    bad, _ = score(refs, {1: "a plate of food", 2: "a man riding a horse"})
    assert good["CIDEr"] > bad["CIDEr"]
    assert good["BLEU-1"] > bad["BLEU-1"]
    assert set(per_image) == {1, 2}
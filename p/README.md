# Pocket print test

Point a phone at the print (a photo from a dottio, a memory) and the dottio it belongs to arrives: the same folded card, opening and message as the link. It lifts off the print, settles in front of you and stays with you wherever the phone points. Separate from the test app; nothing here touches it.

- `print-at-home.pdf`: the print at its real size (88 x 107 mm). Its code opens this page.
- `app.js`: finds the print from its code with jsQR (Apache 2.0) and moves the card from there. If it can't find the print within 4 seconds, the card arrives anyway.
- `card/`: the walkthrough's own card page. `make/card-patch.py` makes its few changes (see-through behind, any phone height, Safari's cut-out, hooks for the print), so take a new card page from the walkthrough and run that rather than editing it here.
- `card/person-stack.mp4` has the picture on top and the cut-out underneath, because Safari can't play a see-through webm.
- `make/`: the scripts that drew the print, the pretend fridge footage and the film. They expect a scratch folder, so treat them as notes.

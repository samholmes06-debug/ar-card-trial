# Pocket print test

Point a phone at the print (a photo from a dottio, a memory) and the sender rises up from behind it with their message. Separate from the test app; nothing here touches it.

- `print-at-home.pdf`: the print at its real size (88 x 107 mm). Its code opens this page.
- `app.js`: finds the print with MindAR (MIT) and draws the scene with three.js (MIT).
- `lib/controller-*.js` has one change from MindAR 1.2.5: the camera's field of view can be set (`window.__fov`).
- `print.mind` is made from `print.jpg`; if the print changes, make it again (`make/compile.js`).
- `person.mp4` has the colour on top and the cut-out underneath, so Safari can show it.
- `make/`: the scripts that drew the print, the pretend fridge footage and the film. They expect a scratch folder, so treat them as notes.

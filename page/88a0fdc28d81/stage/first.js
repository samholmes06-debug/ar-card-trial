// says it's in the app before anything is drawn, so the test page never shows for a moment
if(/[?&#]app=(1|face)/.test(location.search+location.hash))document.documentElement.classList.add('app');

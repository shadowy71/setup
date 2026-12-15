// The public showcase has its own preference so it never changes the signed-in app.
export const LANDING_THEME_KEY = 'campusplus-landing-theme';
export const LANDING_THEME_SCRIPT = `(function(){var t='light';try{if(localStorage.getItem('${LANDING_THEME_KEY}')==='dark')t='dark'}catch(e){}document.documentElement.setAttribute('data-landing-theme',t)})()`;

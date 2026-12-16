import TdtHandler from './TdtHandler';

const TDT_URL = 'http://api.tianditu.gov.cn/api?v=4.0&tk=dd5c5d05df60ab4eef29010ef2cf8e10'; // IMPORTANT: Replace YOUR_KEY with a valid Tianditu API Key

let mapLoaded = false;

export default class TdtLoader {
  loadJs() {
    if (mapLoaded) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      $.ajax({
        url: TDT_URL,
        dataType: 'script',
        success: () => {
          const checkTdt = setInterval(() => {
            // Assuming `window.T` is the global object for Tianditu
            if (window.T && window.T.Map) {
              mapLoaded = true;
              clearInterval(checkTdt);
              resolve();
            }
          }, 500);
        },
        error: reject,
      });
    });
  }

  createHandler(container, options) {
    return new TdtHandler(container, options);
  }
}

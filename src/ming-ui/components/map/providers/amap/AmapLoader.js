// 引入高德地图JSAP
// 含插件Autocomplete，Geocoder，Geolocation，ToolBar，Scale，CitySearch
import AmapHandler from './AmapHandler';
import { AMAP_KEY } from '../../config';

const AMAP_URL =
  `https://webapi.amap.com/maps?v=1.3&key=${AMAP_KEY}&plugin=AMap.Autocomplete,AMap.PlaceSearch,AMap.Geocoder,AMap.Geolocation,AMap.ToolBar,AMap.Scale,AMap.CitySearch`;

let map;

export default class AmapLoader {
  loadJs(url) {
    if (map) {
      return map;
    } else {
      return new Promise((resolve, reject) => {
        $.ajax({
          url: url || AMAP_URL,
          dataType: 'script',
        });
        const aMapTimer = setInterval(() => {
          if (window.AMap && window.AMap.Map) {
            resolve(window.AMap);
            clearInterval(aMapTimer);
          }
        }, 500);
      });
    }
  }

  createHandler(container, options) {
    return new AmapHandler(container, options);
  }
}


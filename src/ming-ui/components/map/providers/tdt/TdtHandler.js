/* eslint-disable */
import _ from 'lodash';

// Tianditu Handler implementation, mirroring AmapHandler.js
export default class TdtHandler {
  constructor(container = document.createElement('div'), mapOptions = {}) {
    this.searchMarker = null; // 搜索结果点标记
    this.rangeCircle = null; // 圆形范围

    // 创建地图实例
    this.map = new T.Map(container, {
      projection: 'EPSG:4326', // Use LngLat coordinates
      ...mapOptions,
    });
    // 设置默认中心点和缩放级别
    this.map.centerAndZoom(new T.LngLat(116.40769, 39.89945), mapOptions.zoom || 12);
  }

  // --- Interface Methods --- //

  // 销毁地图
  destroyMap() {
    if (this.map) {
      this.map.clearOverLays();
      this.map = null;
    }
    this.searchMarker = null;
    this.rangeCircle = null;
  }

  // 指定地图显示位置
  setPosition(lng, lat, zoom = 15) {
    if (!this.map) return;
    this.map.centerAndZoom(new T.LngLat(lng, lat), zoom);
  }

  // 初始化控件
  initTool() {
    if (!this.map) return;
    const zoomControl = new T.Control.Zoom();
    const scaleControl = new T.Control.Scale();
    this.map.addControl(zoomControl);
    this.map.addControl(scaleControl);
  }

  // 事件绑定
  _bindListener(map, name, callback) {
    map.addEventListener(name, callback);
  }

  // 解除绑定
  _unBindListener(map, name, callback) {
    map.removeEventListener(name, callback);
  }

  // 监听地图点击
  onClick(callback) {
    if (!this.map) return;
    this._bindListener(this.map, 'click', e => {
      const lng = e.lnglat.getLng();
      const lat = e.lnglat.getLat();
      this.getAddress(lng, lat, (address, name) => {
        callback(lng, lat, address, name);
      });
    });
  }

  // 监听地图移动
  moveEnd(callback) {
    if (!this.map) return;
    this._bindListener(this.map, 'moveend', () => {
      const center = this.map.getCenter();
      const lng = center.getLng();
      const lat = center.getLat();
      this.getAddress(lng, lat, (address, name) => {
        callback(lng, lat, address, name);
      });
    });
  }

  // 根据输入关键字提示匹配信息 (TDT doesn't have a direct autocomplete, use search)
  autoCompleteSearch(keyword, callback) {
    if (!keyword) {
      callback('no_data', { tips: [] });
      return;
    }
    const search = new T.LocalSearch(this.map, {
      pageCapacity: 10,
      onSearchComplete: result => {
        const pois = result.getPois() || [];
        const tips = pois.map(poi => ({
          name: poi.name,
          address: poi.address,
          location: {
            lng: poi.lonlat.split(',')[0],
            lat: poi.lonlat.split(',')[1],
          },
        }));
        if (tips.length > 0) {
          callback('complete', { tips });
        } else {
          callback('no_data', { tips: [] });
        }
      },
    });
    search.search(keyword);
  }

  // 添加搜索后的结果---点标记
  addSearchMarker(lng, lat) {
    if (!this.map) return;
    this.removeMarker('searchMarker');
    this.searchMarker = new T.Marker(new T.LngLat(lng, lat), {
      icon: new T.Icon({
        iconUrl: 'https://webapi.amap.com/theme/v1.3/markers/n/mark_r.png', // Borrow AMAP's icon
        iconSize: new T.Point(19, 31),
        iconAnchor: new T.Point(10, 31),
      }),
    });
    this.map.addOverLay(this.searchMarker);
  }

  // 清空点标记
  removeMarker(marker) {
    if (this[marker]) {
      this.map.removeOverLay(this[marker]);
      this[marker] = null;
    }
  }

  // 添加范围--圆形覆盖物
  addRangeCircle(lng, lat, radius = 300) {
    if (!this.map) return;
    this.removeRangeCircle();
    this.rangeCircle = new T.Circle(new T.LngLat(lng, lat), radius, {
      color: '#3388FF',
      weight: 2,
      opacity: 0.5,
      fillColor: '#3388FF',
      fillOpacity: 0.2,
      lineStyle: 'solid',
    });
    this.map.addOverLay(this.rangeCircle);
  }

  // 清除圆形范围
  removeRangeCircle() {
    if (this.rangeCircle) {
      this.map.removeOverLay(this.rangeCircle);
      this.rangeCircle = null;
    }
  }

  // 获取当前位置
  getCurrentPos(callback, openCityPos = true) {
    const geolocation = new T.Geolocation();
    const handlerInstance = this; // Save the context of the TdtHandler instance.

    geolocation.getCurrentPosition(function (result) {
      // Inside this function, `this` is the `geolocation` object.
      // `handlerInstance` is the `TdtHandler` object.
      if (this.getStatus() === 0 && result && result.lnglat) {
        const formattedResult = {
          position: {
            lng: result.lnglat.getLng(),
            lat: result.lnglat.getLat(),
          },
        };
        handlerInstance.getAddress(formattedResult.position.lng, formattedResult.position.lat, (address, name) => {
          formattedResult.formattedAddress = address;
          formattedResult.addressComponent = { building: name };
          callback('complete', formattedResult);
        });
      } else {
        if (openCityPos) {
          handlerInstance.getCurrentCityPos(callback);
        } else {
          callback('error', { message: 'Geolocation failed.' });
        }
      }
    }, {
      timeout: 5000, // 超过5秒后停止定位，默认：无穷大
    });
  }

  // 根据ip获取城市
  getCurrentCityPos(callback) {
    // --- 天地图 T.LocalCity API 实现 (当前不稳定, 暂时注释) ---
    // try {
    //   const localCity = new T.LocalCity();
    //   // 正确的方法是 .location(callback)
    //   localCity.location(result => {
    //     // 根据官方示例, 回调只在成功时触发, result包含lnglat和cityName
    //     if (result && result.lnglat) {
    //       const formattedResult = {
    //         addressComponent: { building: result.cityName || '' },
    //         formattedAddress: result.cityName || '',
    //         position: {
    //           lng: result.lnglat.getLng(),
    //           lat: result.lnglat.getLat(),
    //         },
    //       };
    //       callback('complete', formattedResult);
    //     } else {
    //       // 如果IP定位因网络等原因返回了无效结果, 则回退到北京
    //       const beijing = { lng: 116.40769, lat: 39.89945 };
    //       callback('complete', {
    //         addressComponent: { building: '北京市' },
    //         formattedAddress: '北京市',
    //         position: {
    //           lng: beijing.lng,
    //           lat: beijing.lat,
    //         },
    //       });
    //     }
    //   });
    // } catch (e) {
    //   // 如果T.LocalCity类不存在或执行出错, 也回退到北京
    //   console.error("T.LocalCity IP location failed:", e);
    //   const beijing = { lng: 116.40769, lat: 39.89945 };
    //   callback('complete', {
    //     addressComponent: { building: '北京市' },
    //     formattedAddress: '北京市',
    //     position: {
    //       lng: beijing.lng,
    //       lat: beijing.lat,
    //     },
    //   });
    // }

    // --- 第三方 IP 定位 API 实现 (当前使用) ---
    const fallbackToBeijing = () => {
      const beijing = { lng: 116.40769, lat: 39.89945 };
      callback('complete', {
        addressComponent: { building: '北京市' },
        formattedAddress: '北京市',
        position: {
          lng: beijing.lng,
          lat: beijing.lat,
        },
      });
    };

    $.ajax({
      url: 'https://location.tianditu.gov.cn/data/getCityName',
      type: 'GET',
      success: function (data) {
        if (data && data.code === 200 && data.data) {
          const formattedResult = {
            addressComponent: { building: data.data.city || '' },
            formattedAddress: data.data.city || '',
            position: {
              lng: data.data.lng,
              lat: data.data.lat,
            },
          };
          callback('complete', formattedResult);
        } else {
          fallbackToBeijing();
        }
      },
      error: function () {
        fallbackToBeijing();
      },
    });
  }

  // 根据经纬度,获得地址
  getAddress(lng, lat, callback) {
    const geocoder = new T.Geocoder();
    geocoder.getLocation(new T.LngLat(lng, lat), result => {
      if (result && result.formatted_address) {
        const addressComponent = result.getAddressComponent();
        const name = addressComponent.poi || addressComponent.street || '';
        callback(result.formatted_address, name);
      } else {
        callback('', '');
      }
    });
  }

  // 根据地址,查询经纬度
  getLocation(address, callback) {
    const geocoder = new T.Geocoder();
    geocoder.getPoint(address, result => {
      if (result && result.getStatus() === 0) {
        const lng = result.getLocation().getLng();
        const lat = result.getLocation().getLat();
        // TDT doesn't return formattedAddress here, so we use the original address
        callback(lng, lat, address);
      } else {
        // 获取经纬度失败
        callback(null, null, null);
      }
    });
  }

  // 关键字搜索
  search(keyword, callback) {
    const search = new T.LocalSearch(this.map, {
      pageCapacity: 50,
      onSearchComplete: result => {
        const pois = result.getPois() || [];
        if (pois.length > 0) {
          const formattedResult = {
            poiList: {
              pois: pois.map(poi => ({
                name: poi.name,
                address: poi.address,
                location: {
                  lng: poi.lonlat.split(',')[0],
                  lat: poi.lonlat.split(',')[1],
                },
              })),
            },
          };
          callback('complete', formattedResult);
        } else {
          callback('no_data', { poiList: { pois: [] } });
        }
      },
    });
    search.search(keyword);
  }

  // 周边搜索
  searchNearBy(keyword, center, radius, callback) {
    // TDT API does not allow empty keyword for nearby search.
    // It interprets it as "all categories", which exceeds the limit of 4.
    // We provide a set of default categories to simulate "search all nearby".
    const searchKeyword = keyword || '小区,写字楼,公司,酒店';

    const centerPoint = new T.LngLat(center[0], center[1]);
    const search = new T.LocalSearch(this.map, {
      pageCapacity: 50,
      onSearchComplete: result => {
        const pois = result.getPois() || [];
        if (pois.length > 0) {
          const formattedResult = {
            poiList: {
              pois: pois.map(poi => ({
                name: poi.name,
                address: poi.address,
                location: {
                  lng: poi.lonlat.split(',')[0],
                  lat: poi.lonlat.split(',')[1],
                },
              })),
            },
          };
          callback('complete', formattedResult);
        } else {
          callback('no_data', { poiList: { pois: [] } });
        }
      },
    });
    search.searchNearby(searchKeyword, centerPoint, radius);
  }

  // 计算两点距离
  calculateDistance(point1, point2) {
    if (!this.map) return 0;
    const p1 = new T.LngLat(point1.lng, point1.lat);
    const p2 = new T.LngLat(point2[0], point2[1]);
    return this.map.getDistance(p1, p2);
  }
}

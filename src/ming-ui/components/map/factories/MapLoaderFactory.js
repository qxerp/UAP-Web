import AmapLoader from '../providers/amap/AmapLoader';
import TdtLoader from '../providers/tdt/TdtLoader';
import { MAP_PROVIDER } from '../config';

const loaders = {
  amap: new AmapLoader(),
  tdt: new TdtLoader(),
};

export default {
  getLoader: (provider = MAP_PROVIDER) => {
    return loaders[provider];
  },
};

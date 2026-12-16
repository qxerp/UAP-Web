import { combineReducers } from 'redux';
import sheet from 'src/pages/worksheet/redux/reducers';
import mobile from 'pages/Mobile/redux/reducers';

export function makeMobileRootReducer() {
  return combineReducers({ sheet, mobile });
}

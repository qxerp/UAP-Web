import EventEmitter from 'events';
import thunkMiddleware from 'redux-thunk';
import { applyMiddleware, compose, createStore } from 'redux';
import { makeMobileRootReducer } from './mobileReducers';

function promiseMiddleware({ dispatch }) {
  return next => action => action && action.then ? action.then(dispatch) : next(action);
}

function eventMiddleware(emitter) {
  return () => {
    return next => action => {
      next(action);
      emitter.emit(action.type, action);
    };
  };
}

export function configureMobileStore(initialState = {}) {
  const emitter = new EventEmitter();
  const middleware = [thunkMiddleware, promiseMiddleware, eventMiddleware(emitter)];

  const enhancers = [];
  if (process.env.NODE_ENV !== 'production') {
    const devToolsExtension = window.__REDUX_DEVTOOLS_EXTENSION__;
    if (typeof devToolsExtension === 'function') {
      enhancers.push(devToolsExtension());
    }
  }

  const store = createStore(makeMobileRootReducer(), initialState, compose(applyMiddleware(...middleware), ...enhancers));
  store.emitter = emitter;

  return store;
}

export default configureMobileStore();

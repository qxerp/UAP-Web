import { wsexcelSocketInit } from 'src/pages/worksheet/common/WorksheetBody/ImportDataFromExcel/ImportDataFromExcel';
import { wsexcelbatchSocketInit } from 'src/pages/worksheet/components/DialogImportExcelCreate/index.js';
import workflowSocketInit from 'src/pages/workflow/socket';
import worksheetSocket from 'worksheet/components/socket';
import appSocketInit from 'src/pages/Admin/app/appManagement/socket';
import exportPivotTableSocket from 'statistics/components/socket';
import customNotice from './customNotice';
import { notification } from 'antd';
import ChatWebSocketAdapter from './chatAdapter';

export const socketInit = () => {
  window.IM = window.IM || {};

  if (!(window.IM.socket instanceof ChatWebSocketAdapter)) {
    if (window.IM.socket && typeof window.IM.socket.close === 'function') {
      window.IM.socket.close();
    }
    window.IM.socket = new ChatWebSocketAdapter();
  }

  if (!window.IM.socket.connected && !window.IM.socket.connecting && !window.IM.socket.unavailable) {
    window.IM.socket.connect();
  }
};

export default () => {
  notification.config({
    maxCount: 3,
  });
  // socket 初始化
  socketInit();

  // 未初始化不监听事件
  if (window.IM === undefined) return;

  // 自定义按钮监听
  worksheetSocket();
  // 工作表导入行记录
  wsexcelSocketInit();
  // 工作流推送
  workflowSocketInit();
  // 导出应用
  !md.global.Account.isPortal && appSocketInit();
  // 透视表导出
  exportPivotTableSocket();
  // 自定义通知
  customNotice();

  wsexcelbatchSocketInit();
};

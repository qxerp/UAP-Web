import deploymentPath from 'src/util/deploymentAsset';

export const controllerName = 'Workflow';

export function integrationServer() {
  const server = __api_server__.integration || md.global.Config.IntegrationAPIUrl;
  return window.subPath ? deploymentPath(server) : server;
}

export default {
  server: (options = {}) => {
    if (options.isIntegration) {
      return integrationServer();
    } else {
      return __api_server__.workflow || md.global.Config.WorkFlowUrl;
    }
  },
  server2: (options = {}) => {
    if (options.isIntegration) {
      return integrationServer();
    } else {
      return __api_server__.main || md.global.Config.WorkFlowUrl;
    }
  },
  ajaxOptions: {
    url: '',
    type: 'Get',
    cache: false,
    dataType: 'json',
    contentType: 'application/json',
  },
};

import deploymentAssetPath from './deploymentAsset';

const configEndpoints = [
  'AppFileServer',
  'DataPipelineUrl',
  'IntegrationAPIUrl',
  'WorkFlowUrl',
  'WorkflowPluginUrl',
  'WorksheetDownUrl',
  'WsReportUrl',
  'filePreviewApi',
];
const fileStoreEndpoints = ['attachmentUploadHost', 'documentHost', 'mediaHost', 'pictureHost', 'pubHost', 'uploadHost'];

export function applyDeploymentPaths({ Config, FileStoreConfig }) {
  if (typeof window === 'undefined' || !window.subPath) return;

  for (const [config, keys] of [[Config, configEndpoints], [FileStoreConfig, fileStoreEndpoints]]) {
    for (const key of keys) {
      if (config && typeof config[key] === 'string') {
        config[key] = deploymentAssetPath(config[key]);
      }
    }
  }
}

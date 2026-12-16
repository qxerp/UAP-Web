import React, { Component } from 'react';
import { connect } from 'react-redux';
import { withRouter } from 'react-router-dom';
import FileSidebar from './components/FileSidebar';
import FileList from './components/FileList';
import FileUpload from './components/FileUpload';
import TrashView from './components/TrashView';
import './style.less';

// Actions (inline simple dispatch helpers)
const setItems = items => ({ type: 'FILEDRIVE_SET_ITEMS', items });
const setLoading = isLoading => ({ type: 'FILEDRIVE_SET_LOADING', isLoading });
const openFolder = (folderId, path) => ({ type: 'FILEDRIVE_OPEN_FOLDER', folderId, path });
const setTrash = items => ({ type: 'FILEDRIVE_SET_TRASH', items });
const setSearch = items => ({ type: 'FILEDRIVE_SET_SEARCH', items });
const toggleTrash = () => ({ type: 'FILEDRIVE_TOGGLE_TRASH' });

import ajax from 'src/api/fileDrive';

@withRouter
@connect(state => ({ fileDrive: state.fileDrive }))
export default class FileDriveEntry extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showUpload: false,
      searchKeyword: '',
    };
  }

  componentDidMount() {
    // 加载根目录
    this.loadFolder('');
  }

  loadFolder = folderId => {
    const { dispatch } = this.props;
    dispatch(setLoading(true));
    ajax.getFileList({ parentId: folderId || '', projectId: '' }).then(res => {
      const items = Array.isArray(res) ? res : (res.data || []);
      dispatch(setItems(items));
      dispatch(openFolder(folderId || null, this.buildPath(folderId)));
    });
  };

  buildPath = folderId => {
    // 简单面包屑路径（单层）
    return folderId ? [{ id: '', name: '全部文件' }, { id: folderId, name: '...' }] : [{ id: '', name: '全部文件' }];
  };

  handleSearch = keyword => {
    const { dispatch } = this.props;
    this.setState({ searchKeyword: keyword });
    if (!keyword) {
      this.loadFolder(this.props.fileDrive.currentFolder);
      return;
    }
    ajax.searchFiles({ keyword }).then(res => {
      const items = Array.isArray(res) ? res : (res.data || []);
      dispatch(setSearch(items));
    });
  };

  handleOpenTrash = () => {
    const { dispatch } = this.props;
    ajax.listTrash().then(res => {
      const items = Array.isArray(res) ? res : (res.data || []);
      dispatch(setTrash(items));
    });
  };

  handleUploadComplete = fileId => {
    this.setState({ showUpload: false });
    this.loadFolder(this.props.fileDrive.currentFolder);
  };

  render() {
    const { fileDrive } = this.props;
    const { showUpload, searchKeyword } = this.state;

    return (
      <div className="fileDrive flexRow">
        <FileSidebar
          currentFolder={fileDrive.currentFolder}
          isTrashView={fileDrive.isTrashView}
          onSelectFolder={this.loadFolder}
          onOpenTrash={this.handleOpenTrash}
          onUpload={() => this.setState({ showUpload: true })}
        />
        <div className="fileDriveMain flex">
          {fileDrive.isTrashView ? (
            <TrashView
              items={fileDrive.trash}
              onRestore={fileId => this.handleRestore(fileId)}
              onPermanentDelete={fileId => this.handlePermanentDelete(fileId)}
              onBack={() => this.props.dispatch(toggleTrash())}
            />
          ) : (
            <FileList
              items={fileDrive.searchResults.length > 0 ? fileDrive.searchResults : fileDrive.items}
              isLoading={fileDrive.isLoading}
              currentFolder={fileDrive.currentFolder}
              currentPath={fileDrive.currentPath}
              searchKeyword={searchKeyword}
              onSearch={this.handleSearch}
              onOpenFolder={folderId => this.loadFolder(folderId)}
              onRefresh={() => this.loadFolder(fileDrive.currentFolder)}
              onUpload={() => this.setState({ showUpload: true })}
            />
          )}
        </div>
        {showUpload && (
          <FileUpload
            folderId={fileDrive.currentFolder}
            onClose={() => this.setState({ showUpload: false })}
            onComplete={this.handleUploadComplete}
          />
        )}
      </div>
    );
  }

  handleRestore = fileId => {
    ajax.restoreFile({ fileId }).then(() => {
      this.handleOpenTrash();
    });
  };

  handlePermanentDelete = fileId => {
    ajax.permanentDelete({ fileId }).then(() => {
      this.handleOpenTrash();
    });
  };
}

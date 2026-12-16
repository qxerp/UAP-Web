// FileDrive Redux — initial state
const defaultState = {
  currentFolder: null,       // 当前打开的文件夹ID
  currentPath: [],            // 面包屑路径 [{id, name}]
  items: [],                  // 当前列表项（文件夹+文件）
  allFolders: [],             // 侧边文件树完整列表
  trash: [],                  // 回收站列表
  searchResults: [],          // 搜索结果
  isLoading: false,
  isTrashView: false,         // 是否在回收站视图
  selectedItems: [],          // 选中的文件/文件夹ID列表
  viewType: 'list',           // list | grid
  sortBy: 'updateTime',       // 排序字段
  sortOrder: 'desc',
};

export default function fileDrive(state = defaultState, action) {
  switch (action.type) {
    case 'FILEDRIVE_SET_LOADING':
      return { ...state, isLoading: action.isLoading };

    case 'FILEDRIVE_SET_ITEMS':
      return { ...state, items: action.items, isLoading: false };

    case 'FILEDRIVE_SET_FOLDERS':
      return { ...state, allFolders: action.folders };

    case 'FILEDRIVE_SET_TRASH':
      return { ...state, trash: action.items, isTrashView: true };

    case 'FILEDRIVE_SET_SEARCH':
      return { ...state, searchResults: action.items };

    case 'FILEDRIVE_OPEN_FOLDER':
      return {
        ...state,
        currentFolder: action.folderId,
        currentPath: action.path,
        isTrashView: false,
        searchResults: [],
      };

    case 'FILEDRIVE_TOGGLE_TRASH':
      return { ...state, isTrashView: !state.isTrashView };

    case 'FILEDRIVE_SET_VIEW_TYPE':
      return { ...state, viewType: action.viewType };

    case 'FILEDRIVE_SET_SORT':
      return { ...state, sortBy: action.sortBy, sortOrder: action.sortOrder };

    case 'FILEDRIVE_ADD_ITEM':
      return { ...state, items: [...state.items, action.item] };

    case 'FILEDRIVE_REMOVE_ITEMS':
      return {
        ...state,
        items: state.items.filter(i => !action.ids.includes(i.folderId || i.id)),
      };

    case 'FILEDRIVE_UPDATE_ITEM':
      return {
        ...state,
        items: state.items.map(i =>
          (i.folderId === action.id || i.id === action.id) ? { ...i, ...action.updates } : i,
        ),
      };

    case 'FILEDRIVE_RESET':
      return { ...defaultState };

    default:
      return state;
  }
}

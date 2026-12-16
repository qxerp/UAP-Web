import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import styled from 'styled-components';
	import { Icon } from 'ming-ui';
	import { Responsive, WidthProvider } from 'react-grid-layout';
	import 'react-grid-layout/css/styles.css';
import favoriteApi from 'src/api/favorite';
import { navigateTo } from 'router/navigateTo';
import ChartCard from 'src/pages/Statistics/Card';
import {
  buildFavoriteCardProps,
  buildFavoriteSourceLabel,
  createFavoriteLoadState,
  navigateToFavoriteSource,
  reduceFavoriteLoadState,
  selectLoadableFavoriteIds,
  shouldRemoveFavoriteAfterLoadError,
  sortChartFavorites,
} from './utils';

const MAX_ACTIVE_REQUESTS = 4;
const EMPTY_FAVORITE_ORDER = [];
	const ResponsiveChartGrid = WidthProvider(Responsive);

	const buildFavoriteLayouts = favorites => ({
	  lg: favorites.map((favorite, index) => ({ i: favorite.favoriteId, x: index % 2, y: Math.floor(index / 2), w: 1, h: 1 })),
	  sm: favorites.map((favorite, index) => ({ i: favorite.favoriteId, x: 0, y: index, w: 1, h: 1 })),
	});

	const orderChartFavorites = (favorites, favoriteOrder) => {
	  const orderIndex = new Map((favoriteOrder || []).map((favoriteId, index) => [favoriteId, index]));
	  return sortChartFavorites(favorites).sort((left, right) => {
		const leftIndex = orderIndex.has(left.favoriteId) ? orderIndex.get(left.favoriteId) : Number.MAX_SAFE_INTEGER;
		const rightIndex = orderIndex.has(right.favoriteId) ? orderIndex.get(right.favoriteId) : Number.MAX_SAFE_INTEGER;
		return leftIndex - rightIndex;
	  });
	};

const Section = styled.section`
  margin-bottom: 20px;

  .chartFavoritesTitle {
    display: flex;
    align-items: center;
    height: 48px;
    padding: 0 20px;
    font-size: 17px;
    font-weight: bold;
    background: #fff;
    border-radius: 8px 8px 0 0;
    border-bottom: 1px solid #f0f0f0;
  }

  .chartFavoritesBody {
    padding: 20px;
    background: #fff;
    border-radius: 0 0 8px 8px;
  }

  .chartFavoritesGrid {
		position: relative;
  }

  .chartFavoriteSlot {
    position: relative;
    min-width: 0;
		height: 100%;
    overflow: hidden;
    background: #fff;
    border: 1px solid #e5e5e5;
    border-radius: 6px;
    box-sizing: border-box;
  }

	.chartFavoriteDragHandle {
		position: absolute;
		z-index: 6;
		top: 16px;
		left: 8px;
		color: #bdbdbd;
		cursor: move;
		visibility: hidden;
		transition: color 0.2s;
	}

	.chartFavoriteSlot:hover .chartFavoriteDragHandle {
		color: #757575;
		visibility: visible;
	}

	.chartFavoriteContent {
		position: relative;
		height: 100%;
		min-width: 0;
		margin-left: 30px;
		box-sizing: border-box;
	}

  .chartFavoriteSource {
    position: absolute;
    z-index: 2;
    right: 12px;
    bottom: 8px;
    left: 12px;
    display: flex;
    align-items: center;
    min-width: 0;
    height: 24px;
    color: #9e9e9e;
    font-size: 12px;
  }

  .chartFavoriteSourceText {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;

    &:hover {
      color: #1677ff;
    }
  }

  .chartFavoriteCard {
    height: 100%;
    padding-bottom: 28px;
    box-sizing: border-box;
  }

  .chartFavoritePlaceholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: #9e9e9e;
  }

  .chartFavoriteSkeleton {
    background: linear-gradient(100deg, #f3f4f6 20%, #fafafa 40%, #f3f4f6 60%);
    background-size: 200% 100%;
    animation: chartFavoriteSkeleton 1.4s ease infinite;
  }

  .chartFavoriteRetry {
    margin-top: 12px;
    padding: 6px 18px;
    color: #1677ff;
    background: #fff;
    border: 1px solid #1677ff;
    border-radius: 4px;
    cursor: pointer;
  }

  @keyframes chartFavoriteSkeleton {
    from {
      background-position: 100% 0;
    }
    to {
      background-position: -100% 0;
    }
  }

`;

export default function ChartFavorites({ projectId, refreshKey, chartCollectOrder = EMPTY_FAVORITE_ORDER, onOrderChange = () => {} }) {
  const gridRef = useRef(null);
  const [favorites, setFavorites] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [loadState, dispatchLoadState] = useReducer(reduceFavoriteLoadState, undefined, createFavoriteLoadState);
	const [favoriteOrder, setFavoriteOrder] = useState(chartCollectOrder);
	const sortedFavorites = useMemo(() => orderChartFavorites(favorites, favoriteOrder), [favorites, favoriteOrder]);
	const layouts = useMemo(() => buildFavoriteLayouts(sortedFavorites), [sortedFavorites]);

	useEffect(() => {
		setFavoriteOrder(chartCollectOrder);
	}, [chartCollectOrder]);

	const handleDragStop = useCallback(
		layout => {
			const nextOrder = layout
				.slice()
				.sort((left, right) => left.y - right.y || left.x - right.x)
				.map(item => item.i);
		setFavoriteOrder(nextOrder);
		onOrderChange(nextOrder);
		},
		[onOrderChange],
	);

  const removeFavoriteCard = useCallback(favoriteId => {
    setFavorites(items => items.filter(item => item.favoriteId !== favoriteId));
    dispatchLoadState({ type: 'remove', favoriteId });
  }, []);

  useEffect(() => {
    let disposed = false;
    setListLoading(true);
    setFavorites([]);
    dispatchLoadState({ type: 'reset' });
    const request = favoriteApi.getAllFavorites({ type: 2, projectId });
    request.then(data => {
      if (disposed) return;
      setFavorites(Array.isArray(data) ? data : []);
      setListLoading(false);
    });
    if (request.fail) {
      request.fail(() => {
        if (disposed) return;
        setFavorites([]);
        setListLoading(false);
      });
    }
    return () => {
      disposed = true;
      if (request.abort) request.abort();
    };
  }, [projectId, refreshKey]);

  useEffect(() => {
    if (listLoading || !sortedFavorites.length || !gridRef.current) return undefined;
    const favoriteIds = sortedFavorites.map(item => item.favoriteId);
    if (typeof IntersectionObserver === 'undefined') {
      dispatchLoadState({ type: 'visible', favoriteIds });
      return undefined;
    }
    const observer = new IntersectionObserver(
      entries => {
        const visibleIds = entries
          .filter(entry => entry.isIntersecting)
          .map(entry => entry.target.getAttribute('data-favorite-id'))
          .filter(Boolean);
        if (visibleIds.length) dispatchLoadState({ type: 'visible', favoriteIds: visibleIds });
      },
      { rootMargin: '240px 0px' },
    );
    gridRef.current.querySelectorAll('[data-favorite-id]').forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [sortedFavorites, listLoading]);

  useEffect(() => {
    const favoriteIds = selectLoadableFavoriteIds(
      sortedFavorites,
      loadState.visibleIds,
      loadState.loadingIds,
      loadState.loadedIds,
      MAX_ACTIVE_REQUESTS,
    );
    if (favoriteIds.length) dispatchLoadState({ type: 'schedule', favoriteIds });
  }, [sortedFavorites, loadState]);

  const handleLoadError = useCallback(
    (favoriteId, error) => {
      if (shouldRemoveFavoriteAfterLoadError(error)) {
        removeFavoriteCard(favoriteId);
        return;
      }
      dispatchLoadState({ type: 'fail', favoriteId });
    },
    [removeFavoriteCard],
  );

  const handleSourceJump = useCallback(
    favorite => {
      navigateToFavoriteSource(favorite, {
        currentProjectId: projectId,
        navigate: navigateTo,
        switchProject: targetProjectId => {
          safeLocalStorageSetItem('currentProjectId', targetProjectId);
          const targetProject = ((md.global.Account && md.global.Account.projects) || []).find(
            item => String(item.projectId) === String(targetProjectId),
          );
          if (targetProject) emitter.emit('CHANGE_CURRENT_PROJECT', targetProject);
        },
      });
    },
    [projectId],
  );

  if (!listLoading && !sortedFavorites.length) return null;

	  return (
	    <Section>
	      <div className="chartFavoritesTitle">{_l('图表收藏')}</div>
		      <div className="chartFavoritesBody" ref={gridRef}>
	      {listLoading ? (
	        <div className="chartFavoriteSlot chartFavoriteSkeleton" />
	      ) : (
		<ResponsiveChartGrid
		  className="chartFavoritesGrid"
		  layouts={layouts}
		  breakpoints={{ lg: 900, sm: 0 }}
		  cols={{ lg: 2, sm: 1 }}
		  rowHeight={320}
		  margin={[20, 20]}
		  containerPadding={[0, 0]}
		  isResizable={false}
		  draggableHandle=".chartFavoriteDragHandle"
		  onDragStop={handleDragStop}
		>
	        {sortedFavorites.map(favorite => {
          const { favoriteId } = favorite;
          const scheduled = loadState.loadingIds.has(favoriteId) || loadState.loadedIds.has(favoriteId);
          const loaded = loadState.loadedIds.has(favoriteId);
          const failed = loadState.failedIds.has(favoriteId);
          const sourceLabel = buildFavoriteSourceLabel(favorite);
          return (
				<div className="chartFavoriteSlot" data-favorite-id={favoriteId} key={favoriteId}>
				  {loaded && <Icon className="chartFavoriteDragHandle Font14" icon="drag" />}
				  <div className="chartFavoriteContent">
	              {scheduled ? (
                <ChartCard
                  {...buildFavoriteCardProps(favorite)}
                  className="chartFavoriteCard"
                  needTimingRefresh={false}
                  onLoad={() => dispatchLoadState({ type: 'complete', favoriteId })}
                  onLoadError={error => handleLoadError(favoriteId, error)}
                  onCancelFavorite={() => removeFavoriteCard(favoriteId)}
                />
              ) : failed ? (
                <div className="chartFavoritePlaceholder">
                  <span>{_l('图表加载失败')}</span>
                  <button
                    className="chartFavoriteRetry"
                    type="button"
                    onClick={() => dispatchLoadState({ type: 'retry', favoriteId })}
                  >
                    {_l('重试')}
                  </button>
				</div>
              ) : (
                <div className="chartFavoritePlaceholder chartFavoriteSkeleton" />
              )}
		              {loaded && sourceLabel && (
	                <div className="chartFavoriteSource">
	                  <span className="chartFavoriteSourceText" onClick={() => handleSourceJump(favorite)}>
	                    {sourceLabel}
	                  </span>
	                </div>
		              )}
				  </div>
		            </div>
	          );
	        })}
	      </ResponsiveChartGrid>
	      )}
	      </div>
	    </Section>
  );
}

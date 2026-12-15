import * as React from "react"
import { useState, useEffect, useCallback } from "react"
import intl from "react-intl-universal"
import { FeedProps } from "./feed"
import DefaultCard from "../cards/default-card"
import { RSSItem } from "../../scripts/models/item"
import { FocusZone, List, AnimationClassNames } from "@fluentui/react"
import { useFeedTabStop } from "../utils/hooks/useFeedTabStop"
import { FeedEnd } from "./feed-end"

const CARD_WIDTH = 280
const CARD_ROW_HEIGHT = 304

function measureContainer(container: HTMLElement) {
    const styles = getComputedStyle(container)
    const paddingX =
        (parseFloat(styles.paddingLeft) || 0) +
        (parseFloat(styles.paddingRight) || 0)
    const paddingY =
        (parseFloat(styles.paddingTop) || 0) +
        (parseFloat(styles.paddingBottom) || 0)
    return {
        width: Math.max(0, container.clientWidth - paddingX),
        height: Math.max(0, container.clientHeight - paddingY),
    }
}

const CardsFeed: React.FC<FeedProps> = props => {
    const { elementRef, onPagesUpdated } = useFeedTabStop()
    const [size, setSize] = useState({
        width: window.innerWidth,
        height: window.innerHeight,
    })

    useEffect(() => {
        if (!props.feed.loaded) return
        const container = elementRef.current
        if (!container) return

        const updateSize = (width: number, height: number) => {
            setSize(prev =>
                prev.width === width && prev.height === height
                    ? prev
                    : { width, height }
            )
        }

        const initial = measureContainer(container)
        updateSize(initial.width, initial.height)

        const observer = new ResizeObserver(entries => {
            const entry = entries[0]
            if (!entry) return
            const { width, height } = entry.contentRect
            updateSize(width, height)
        })
        observer.observe(container)

        return () => {
            observer.disconnect()
        }
    }, [props.feed.loaded, elementRef])

    const elemPerRow = Math.max(1, Math.floor(size.width / CARD_WIDTH))
    const rows = Math.max(1, Math.ceil(size.height / CARD_ROW_HEIGHT))

    const getItemCountForPage = useCallback(() => {
        return elemPerRow * rows
    }, [elemPerRow, rows])

    const getPageHeight = useCallback(() => {
        return rows * CARD_ROW_HEIGHT
    }, [rows])

    const flexFixItems = () => {
        const elemLastRow = props.items.length % elemPerRow
        const items = [...props.items]
        for (let i = 0; i < elemPerRow - elemLastRow; i += 1) items.push(null)
        return items
    }

    const onRenderItem = (item: RSSItem, index: number) =>
        item ? (
            <DefaultCard
                feedId={props.feed._id}
                key={item._id}
                item={item}
                source={props.sourceMap[item.source]}
                filter={props.filter}
                shortcuts={props.shortcuts}
                markRead={props.markRead}
                contextMenu={props.contextMenu}
                showItem={props.showItem}
            />
        ) : (
            <div className="flex-fix" key={"f-" + index}></div>
        )

    return (
        props.feed.loaded && (
            <FocusZone
                elementRef={elementRef}
                as="div"
                id="refocus"
                className="cards-feed-container"
                data-is-scrollable>
                <List
                    key={`${elemPerRow}-${rows}`}
                    className={AnimationClassNames.slideUpIn10}
                    items={flexFixItems()}
                    onRenderCell={onRenderItem}
                    onPagesUpdated={onPagesUpdated}
                    getItemCountForPage={getItemCountForPage}
                    getPageHeight={getPageHeight}
                    ignoreScrollingState
                    usePageCache
                />
                <FeedEnd feed={props.feed} loadMore={props.loadMore} />
                {props.items.length === 0 && (
                    <div className="empty">{intl.get("article.empty")}</div>
                )}
            </FocusZone>
        )
    )
}

export default CardsFeed

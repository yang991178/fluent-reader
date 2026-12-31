import * as React from "react"
import { useEffect, useRef, useState } from "react"
import intl from "react-intl-universal"
import { Button, Input } from "@fluentui/react-components"
import {
    ChevronDown16Regular,
    ChevronUp16Regular,
    Dismiss16Regular,
} from "@fluentui/react-icons"
import { makeStyles } from "@griffel/react"

const useStyles = makeStyles({
    root: {
        position: "absolute",
        top: "44px",
        right: "12px",
        zIndex: 4,
        display: "flex",
        alignItems: "center",
        gap: "4px",
        padding: "4px",
        backgroundColor: "var(--white)",
        border: "1px solid var(--neutralQuaternaryAlt)",
        borderRadius: "4px",
        boxShadow:
            "0 1.6px 3.6px 0 rgba(0, 0, 0, 0.132), 0 0.3px 0.9px 0 rgba(0, 0, 0, 0.108)",
    },
    input: {
        width: "180px",
    },
    count: {
        minWidth: "44px",
        fontSize: "12px",
        color: "var(--neutralSecondary)",
        textAlign: "center",
        userSelect: "none",
    },
})

type FindResult = {
    active: number
    total: number
}

export default function ArticleFind({
    webview,
    inputRef,
    onClose,
}: {
    webview: React.RefObject<Electron.WebviewTag | null>
    inputRef: React.RefObject<HTMLInputElement | null>
    onClose: () => void
}) {
    const classes = useStyles()
    const [query, setQuery] = useState("")
    const [result, setResult] = useState<FindResult | null>(null)
    const requestId = useRef<number | null>(null)

    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            inputRef.current?.focus()
            inputRef.current?.select()
        })
        return () => cancelAnimationFrame(frame)
    }, [inputRef])

    useEffect(() => {
        const node = webview.current
        if (!node) return
        const handleFound = (event: Electron.FoundInPageEvent) => {
            if (event.result.requestId !== requestId.current) return
            setResult({
                active: event.result.activeMatchOrdinal,
                total: event.result.matches,
            })
        }
        node.addEventListener("found-in-page", handleFound)
        return () => {
            node.removeEventListener("found-in-page", handleFound)
        }
    }, [webview])

    const stop = () => {
        requestId.current = null
        webview.current?.stopFindInPage("clearSelection")
    }

    const search = (value: string) => {
        setQuery(value)
        setResult(null)
        const node = webview.current
        if (!node) return
        if (!value) {
            stop()
            return
        }
        requestId.current = node.findInPage(value, { findNext: true })
    }

    const move = (forward: boolean) => {
        const node = webview.current
        if (!node || !query) return
        requestId.current = node.findInPage(query, {
            forward,
            findNext: false,
        })
    }

    const close = () => {
        stop()
        webview.current?.focus()
        onClose()
    }

    return (
        <div
            className={classes.root}
            onKeyDown={event => {
                if (event.key === "Escape") {
                    event.preventDefault()
                    event.stopPropagation()
                    close()
                }
            }}>
            <Input
                ref={inputRef}
                className={classes.input}
                size="small"
                value={query}
                placeholder={intl.get("article.findInPage")}
                aria-label={intl.get("article.findInPage")}
                onChange={(_, data) => search(data.value)}
                onKeyDown={event => {
                    if (event.key === "Enter") {
                        event.preventDefault()
                        move(!event.shiftKey)
                    }
                }}
            />
            <span className={classes.count} role="status">
                {result ? `${result.active}/${result.total}` : ""}
            </span>
            <Button
                size="small"
                appearance="subtle"
                title={intl.get("article.findPrevious")}
                aria-label={intl.get("article.findPrevious")}
                icon={<ChevronUp16Regular />}
                onClick={() => move(false)}
            />
            <Button
                size="small"
                appearance="subtle"
                title={intl.get("article.findNext")}
                aria-label={intl.get("article.findNext")}
                icon={<ChevronDown16Regular />}
                onClick={() => move(true)}
            />
            <Button
                size="small"
                appearance="subtle"
                title={intl.get("close")}
                aria-label={intl.get("close")}
                icon={<Dismiss16Regular />}
                onClick={close}
            />
        </div>
    )
}

import { PlaygroundBoard } from "@/components/hero/playground-board"
import { CONF_EVENT_VIEW, PLAYGROUND_VIEWS } from "@/components/hero/playground-items"
import { PLAYGROUND_BODIES, PLAYGROUND_CONF_BODY, PLAYGROUND_ORIGIN } from "@/const/playground"

/**
 * Figma "lwasmo": tools and skills badges piled at the bottom of the canvas, which can be dragged
 * and thrown, and an input that drops a box with your message from the sky (see
 * `PlaygroundBoard`). Server Component: the pile is static markup at its Figma positions, the
 * client island only moves it once it is touched, anywhere on the canvas. During the MC Conf period
 * (`conf`) the conference logo joins the pile and the EVENT badge becomes CONF.
 */
export function Playground({ conf = false }: { conf?: boolean }) {
  const bodies = conf ? [...PLAYGROUND_BODIES, PLAYGROUND_CONF_BODY] : PLAYGROUND_BODIES
  return (
    <PlaygroundBoard>
      {bodies.map(({ id, x, y, width, height }) => (
        <div
          key={id}
          aria-hidden
          data-body
          className="pointer-events-auto absolute will-change-transform"
          style={{ left: PLAYGROUND_ORIGIN.x + x, top: PLAYGROUND_ORIGIN.y + y, width, height }}
        >
          {conf && id === "event" ? CONF_EVENT_VIEW : PLAYGROUND_VIEWS[id]}
        </div>
      ))}
    </PlaygroundBoard>
  )
}

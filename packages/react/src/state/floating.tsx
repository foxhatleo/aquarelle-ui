"use client";
import {
  HoverCard as BaseCard,
  PopoverTarget,
  Tooltip as BaseTooltip,
  useHoverCardContext,
  useProps,
} from "@mantine/core";
import { useDidUpdate } from "@mantine/hooks";
import {
  cloneElement,
  isValidElement,
  useCallback,
  useRef,
  useEffect,
  useId,
  useLayoutEffect,
  useState,
  createContext,
  use,
  type ComponentProps,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

import type { StrictProps } from "../components/props.js";
import { useLayer } from "./layers.js";
import { FloatingLayer, Popover } from "./popover.js";
import { withStatics, type WithStatics } from "./statics.js";

// Mantine opens and closes these surfaces. Only one whose state the application owns and wants to hear about follows the
// pointer and keyboard here, because Mantine changes its own state without asking.
type Observed = {
  /**
   * Requests a change when you set `opened`. Otherwise reports each change after it happened.
   */
  onOpenedChange?: (next: boolean) => void;
};
type Options = Pick<ComponentProps<typeof BaseCard>, "events" | "openDelay" | "closeDelay" | "disabled">;
type Listeners = HTMLAttributes<HTMLElement>;
function useTriggers(opened: boolean, request: (next: boolean) => void, options: Options) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef({ opened, request });
  useEffect(() => {
    latest.current = { opened, request };
  });
  const focused = useRef(false);
  const pointer = useRef(false);
  const { openDelay, closeDelay, events, disabled } = options;
  const forget = useCallback(() => {
    focused.current = false;
    pointer.current = false;
    clearTimeout(timer.current);
  }, []);
  useEffect(() => forget, [forget]);
  // It would come back by itself once enabled again, with nothing left on the trigger to close it.
  useDidUpdate(() => {
    if (!disabled) return;
    forget();
    if (opened) request(false);
  }, [disabled]);
  function schedule(next: boolean, ms?: number) {
    clearTimeout(timer.current);
    if (next === opened || (next && disabled)) return;
    if (!ms) request(next);
    else
      timer.current = setTimeout(() => {
        // The owner may have changed it meanwhile.
        if (latest.current.opened !== next) latest.current.request(next);
      }, ms);
  }
  const listeners: Listeners = {
    onMouseEnter() {
      if (events?.hover !== false) {
        pointer.current = true;
        schedule(true, openDelay);
      }
    },
    onMouseLeave() {
      pointer.current = false;
      if (!focused.current) schedule(false, closeDelay);
    },
    onFocus(e) {
      if (
        events?.focus !== false &&
        (!pointer.current || e.currentTarget.matches(":focus-visible, :has(:focus-visible)"))
      ) {
        focused.current = true;
        schedule(true);
      }
    },
    onBlur() {
      focused.current = false;
      if (!pointer.current) schedule(false, closeDelay);
    },
    onTouchEnd() {
      if (events?.touch) schedule(!opened);
    },
  };
  return { listeners, forget };
}
/** Tell an observer what Mantine did. */
function useReport(visible: boolean, onOpenedChange: Observed["onOpenedChange"]) {
  const last = useRef(visible);
  useEffect(() => {
    if (last.current === visible) return;
    last.current = visible;
    onOpenedChange?.(visible);
  }, [visible, onOpenedChange]);
}

function connect(child: ReactNode, listeners: Listeners) {
  if (!isValidElement<Listeners>(child)) return child;
  const handlers = Object.fromEntries(
    Object.entries(listeners).map(([name, fn]) => [
      name,
      (event: React.SyntheticEvent) => {
        const previous = child.props[name as keyof Listeners];
        if (typeof previous === "function") (previous as (e: React.SyntheticEvent) => void)(event);
        if (!event.defaultPrevented) fn(event);
      },
    ]),
  );
  return cloneElement(child, handlers);
}
type CardContext = { events: Listeners; interactive: boolean };
const Card = createContext<CardContext | null>(null);
export type HoverCardProps = StrictProps<ComponentProps<typeof BaseCard>> &
  Observed & {
    /** Whether the card is open, when the application owns the state. Without `onOpenedChange` this pins the card. */
    opened?: boolean;
  };
function ManagedCard(props: HoverCardProps) {
  const {
    opened = false,
    defaultOpened: _,
    initiallyOpened: __,
    onOpenedChange,
    children,
    openDelay,
    closeDelay,
    interactive,
    events,
    ...rest
  } = useProps<HoverCardProps, null>("HoverCard", null, props);
  const request = (next: boolean) => onOpenedChange?.(next);
  const { listeners, forget } = useTriggers(opened, request, {
    disabled: !!rest.disabled,
    ...(openDelay === undefined ? {} : { openDelay }),
    ...(closeDelay === undefined ? {} : { closeDelay }),
    ...(events ? { events } : {}),
  });
  return (
    <Card value={{ events: listeners, interactive: !!interactive && opened }}>
      <Popover
        {...rest}
        opened={opened}
        // A card pinned open without a callback leaves Escape to its dialog.
        closeOnEscape={!!onOpenedChange && rest.closeOnEscape !== false}
        onChange={(next) => {
          if (!next) forget();
          request(next);
        }}
        returnFocus={rest.returnFocus ?? false}
      >
        {children}
      </Popover>
    </Card>
  );
}
interface CardStateProps {
  /** Close at once. The card's own closing function waits for closeDelay, which is meant for a moving pointer. */
  leaving: boolean;
  done: () => void;
  disabled: boolean;
  onOpenedChange: Observed["onOpenedChange"];
  children: ReactNode;
}
function CardState({ leaving, done, disabled, onOpenedChange, children }: CardStateProps) {
  const { opened, closeDropdown } = useHoverCardContext();
  useReport(opened && !disabled, onOpenedChange);
  const close = leaving || (disabled && opened);
  useLayoutEffect(() => {
    if (!close) return;
    closeDropdown();
    done();
  }, [close, closeDropdown, done]);
  return children;
}
function NativeCard({ children, onOpenedChange, defaultOpened, ...props }: HoverCardProps) {
  const { closeOnEscape = true, onDismiss, disabled } = useProps<HoverCardProps, null>("HoverCard", null, props);
  const [leaving, leave] = useState(false);
  const done = useCallback(() => leave(false), []);
  return (
    <Card value={null}>
      <BaseCard
        {...(defaultOpened === undefined ? {} : { initiallyOpened: defaultOpened })}
        {...props}
        closeOnEscape={false}
        {...(leaving || disabled ? { closeDelay: 0 } : {})}
        // Mantine would go on opening a disabled card, show nothing and lose track of the pointer.
        {...(disabled ? { events: { hover: false, focus: false, touch: false } } : {})}
      >
        <CardState leaving={leaving} done={done} disabled={!!disabled} onOpenedChange={onOpenedChange}>
          <FloatingLayer
            enabled={closeOnEscape}
            dismiss={() => {
              leave(true);
              onDismiss?.();
            }}
          >
            {children}
          </FloatingLayer>
        </CardState>
      </BaseCard>
    </Card>
  );
}
// Mantine's card has no `opened`, so a controlled one always needs ours.
function CardSurface(props: HoverCardProps) {
  return props.opened === undefined ? <NativeCard {...props} /> : <ManagedCard {...props} />;
}
export type HoverCardTargetProps = StrictProps<ComponentProps<typeof BaseCard.Target>>;
function CardTarget(props: HoverCardTargetProps) {
  const ctx = use(Card);
  if (!ctx) return <BaseCard.Target {...props} />;
  const { eventPropsWrapperName, children, ...rest } = props;
  if (eventPropsWrapperName && isValidElement<Record<string, unknown>>(children)) {
    return (
      <PopoverTarget {...rest}>
        {cloneElement(children, {
          [eventPropsWrapperName]: { ...(children.props[eventPropsWrapperName] as object), ...ctx.events },
        })}
      </PopoverTarget>
    );
  }
  return <PopoverTarget {...rest}>{connect(children, ctx.events)}</PopoverTarget>;
}
export type HoverCardDropdownProps = StrictProps<ComponentProps<typeof BaseCard.Dropdown>>;
function CardDropdown(props: HoverCardDropdownProps) {
  const ctx = use(Card);
  if (!ctx) return <BaseCard.Dropdown {...props} />;
  return connect(<Popover.Dropdown {...props} />, ctx.interactive ? ctx.events : {});
}
const parts = { Target: CardTarget, Dropdown: CardDropdown };
export const HoverCard: WithStatics<HoverCardProps, typeof BaseCard, typeof parts> = /* @__PURE__ */ withStatics(
  CardSurface,
  BaseCard,
  parts,
);
export { CardTarget as HoverCardTarget, CardDropdown as HoverCardDropdown };

export type TooltipProps = StrictProps<ComponentProps<typeof BaseTooltip>> & Observed;
function resolve(target: TooltipProps["target"]) {
  if (typeof target === "string") return document.querySelector<HTMLElement>(target);
  return target && "current" in target ? target.current : target;
}
/** Mantine hides the bubble once its trigger scrolls out of view, but keeps it open and gives us no ref to it. */
function useBubble() {
  const id = useId();
  const shown = () => document.querySelector(`[data-aq-tip="${id}"]`)?.checkVisibility() !== false;
  return [{ "data-aq-tip": id }, shown] as const;
}
/** The application owns the state and answers each request. */
function ManagedTooltip({ children, ...props }: TooltipProps) {
  const {
    opened = false,
    onOpenedChange,
    interactive,
    disabled,
    target,
    onMouseOver,
    onMouseOut,
    ...options
  } = useProps<TooltipProps, null>("Tooltip", null, props);
  const request = (next: boolean) => onOpenedChange?.(next);
  const { listeners, forget } = useTriggers(opened, request, { ...options, disabled: !!disabled });
  const [mark, shown] = useBubble();
  const dismiss = () => {
    forget();
    request(false);
  };
  useLayer(opened && !disabled, dismiss, shown);
  useEffect(() => {
    const el = resolve(target);
    if (!el) return;
    const events = ["MouseEnter", "MouseLeave", "Focus", "Blur", "TouchEnd"] as const;
    const clean = events.map((name) => {
      const listen = (event: Event) => {
        const handler = listeners[("on" + name) as keyof Listeners];
        if (typeof handler === "function") (handler as (e: Event) => void)(event);
      };
      el.addEventListener(name.toLowerCase(), listen);
      return () => el.removeEventListener(name.toLowerCase(), listen);
    });
    return () => clean.forEach((fn) => fn());
  }, [target, listeners]);
  // Mantine sends the enter and leave handlers to the child and these two to the bubble.
  const bubble: Pick<Listeners, "onMouseOver" | "onMouseOut"> = {
    onMouseOver(event) {
      onMouseOver?.(event as MouseEvent<HTMLDivElement>);
      listeners.onMouseEnter?.(event);
    },
    onMouseOut(event) {
      onMouseOut?.(event as MouseEvent<HTMLDivElement>);
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) listeners.onMouseLeave?.(event);
    },
  };
  const { onOpenedChange: _, ...rest } = props;
  return (
    <BaseTooltip {...rest} {...mark} {...(interactive && opened ? bubble : {})}>
      {connect(children, listeners)}
    </BaseTooltip>
  );
}
/** Mantine follows a separate target with the pointer only. */
function useTargetFocus(target: TooltipProps["target"], enabled: boolean) {
  const [focused, focus] = useState(false);
  // A ref can receive its element in any render, so look it up after each one.
  useEffect(() => {
    const el = enabled && resolve(target);
    if (!el) return;
    const enter = () => el.matches(":focus-visible, :has(:focus-visible)") && focus(true);
    const leave = () => focus(false);
    el.addEventListener("focusin", enter);
    el.addEventListener("focusout", leave);
    return () => {
      el.removeEventListener("focusin", enter);
      el.removeEventListener("focusout", leave);
    };
  });
  return [enabled && focused, focus] as const;
}
type LooseTooltipProps = ComponentProps<typeof BaseTooltip> & Observed;
function NativeTooltip({ onOpenedChange, ...props }: LooseTooltipProps) {
  const merged = useProps<LooseTooltipProps, null>("Tooltip", null, props);
  const { target, events, defaultOpened, disabled, transitionProps } = merged;
  const [visible, show] = useState(!!defaultOpened && !disabled);
  const [leaving, leave] = useState(false);
  const [focused, focus] = useTargetFocus(target, !!events?.focus);
  useReport(visible, onOpenedChange);
  const [mark, shown] = useBubble();
  const dismiss = () => {
    focus(false);
    leave(true);
    show(false);
  };
  useLayer(visible, dismiss, shown);
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Mantine only closes a tooltip on request while it is disabled.
    if (leaving) leave(false);
  }, [leaving]);
  return (
    <BaseTooltip
      {...props}
      {...mark}
      {...(focused ? { opened: true } : {})}
      {...(leaving ? { disabled: true } : {})}
      transitionProps={{
        ...transitionProps,
        // Mantine reports what it shows in no other way.
        onEnter() {
          transitionProps?.onEnter?.();
          show(true);
        },
        onExit() {
          transitionProps?.onExit?.();
          show(false);
        },
      }}
    />
  );
}
function Tip(props: TooltipProps) {
  if (props.opened === undefined) return <NativeTooltip {...props} />;
  return props.onOpenedChange ? <ManagedTooltip {...props} /> : <BaseTooltip {...props} />;
}
export const Tooltip: WithStatics<TooltipProps, typeof BaseTooltip> = /* @__PURE__ */ withStatics(Tip, BaseTooltip);

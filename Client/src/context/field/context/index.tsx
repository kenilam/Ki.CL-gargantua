import React, {
  createContext,
  useContext,
  useRef,
  type PropsWithChildren,
  type RefObject,
} from 'react';

type Props = {
  /** The start of the story without its words, for a page that lists the experiment. */
  preview?: boolean;
  /** Holds the picture it has, or the first one it draws. */
  still?: boolean;
};

type ContextValue = Required<Props> & {
  /** What the page scrolls through while the field stays in view. Its first child is what stays. */
  track: RefObject<HTMLElement | null>;
};

const Context = createContext<ContextValue | null>(null);

const FieldProvider: React.FunctionComponent<PropsWithChildren<Props>> = ({
  children,
  preview = false,
  still = false,
}) => {
  const track = useRef<HTMLElement>(null);

  return (
    <Context.Provider value={{ preview, still, track }}>
      {children}
    </Context.Provider>
  );
};

const useFieldContext = (): ContextValue => {
  const context = useContext(Context);

  if (!context) {
    throw new Error('useFieldContext needs the FieldProvider around it.');
  }

  return context;
};

export { FieldProvider, useFieldContext };

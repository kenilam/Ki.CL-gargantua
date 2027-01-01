import React, {
  createContext,
  useContext,
  useRef,
  type PropsWithChildren,
  type RefObject,
} from 'react';

type Props = {
  /** Starts at the end of the story and stays there, for a preview. */
  settled?: boolean;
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
  settled = false,
  still = false,
}) => {
  const track = useRef<HTMLElement>(null);

  return (
    <Context.Provider value={{ settled, still, track }}>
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

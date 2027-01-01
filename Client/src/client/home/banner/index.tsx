import React from 'react';

// Libraries
import classNames from 'classnames';

// Components
import { Frame } from 'design/components';

// Hooks
import { useTranslation } from 'design/hooks';

// Context
import { Field, FieldProvider, STOPS } from 'gargantua/context';

// Partials
import { Chapter } from './chapter';
import { Track } from './track';
import { Words } from './words';

// Styles
import './styles.scss';

// Constants
import { CLASS_NAME as VIEW } from 'gargantua/constants';

const CLASS_NAME = `${VIEW}__banner`;

const Banner: React.FunctionComponent = () => {
  const { t } = useTranslation('gargantua');

  return (
    <FieldProvider>
      <Track>
        <Frame>
          <div
            className={classNames(
              CLASS_NAME,
              'kicl-overflow-hidden',
              'kicl-position-relative'
            )}
          >
            <Field
              chapters={STOPS.map(({ id }) => {
                return (
                  <Chapter
                    description={t(`${id}_description`)}
                    key={id}
                    title={t(id)}
                  />
                );
              })}
            >
              <Words />
            </Field>
          </div>
        </Frame>
      </Track>
    </FieldProvider>
  );
};

export { Banner };

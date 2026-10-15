import { motion } from 'motion/react';
import { cx } from './ui/app-ui';

type AppLoaderVariant = 'screen' | 'card' | 'inline';

type AppLoaderProps = {
  label?: string;
  description?: string;
  variant?: AppLoaderVariant;
  className?: string;
};

const dotDelays = [0, 0.16, 0.32];

export function AppLoader({
  label = 'Loading data',
  description,
  variant = 'card',
  className,
}: AppLoaderProps) {
  const content = (
    <div
      className={cx(
        'flex items-center',
        variant === 'inline' ? 'gap-2' : 'flex-col justify-center gap-3 text-center',
        className
      )}
    >
      <div className="flex items-center justify-center gap-1.5">
        {dotDelays.map((delay) => (
          <motion.span
            key={delay}
            animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
            transition={{ repeat: Infinity, duration: 0.9, delay, ease: 'easeInOut' }}
            className={cx(
              'rounded-full bg-rose-500',
              variant === 'inline' ? 'h-1.5 w-1.5' : 'h-2 w-2'
            )}
          />
        ))}
      </div>
      <div className={variant === 'inline' ? 'min-w-0' : undefined}>
        <p className={cx(
          'font-mono font-bold uppercase tracking-wider text-muted-foreground',
          variant === 'inline' ? 'text-[9px]' : 'text-xs'
        )}>
          {label}
        </p>
        {description ? (
          <p className="mt-0.5 text-xs font-semibold leading-relaxed text-muted-foreground/80">{description}</p>
        ) : null}
      </div>
    </div>
  );

  if (variant === 'inline') return content;

  if (variant === 'screen') {
    return (
      <div className="app-shell relative z-10 mx-auto flex min-h-[100dvh] items-center justify-center px-6">
        <div className="rounded-[1.5rem] border border-border/40 bg-muted/10 p-1 shadow-2xs">
          <div className="rounded-[calc(1.5rem-0.25rem)] border border-border/60 bg-card p-6 shadow-sm glass-inset">
            {content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[1.5rem] border border-border/40 bg-muted/10 p-1 shadow-2xs">
      <div className="rounded-[calc(1.5rem-0.25rem)] border border-border/60 bg-card p-5 shadow-xs glass-inset">
        {content}
      </div>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import logger from './logger';
import { reportRuntimeError } from './runtimeError';

export const useSocketLogger = (socket, events = {}) => {
  const handlersRef = useRef({});

  useEffect(() => {
    if (!socket) return;

    const wrappedHandlers = {};

    Object.entries(events).forEach(([event, handler]) => {
      const wrappedHandler = (...args) => {
        try {
          logger.socket('⬅️', event, args.length === 1 ? args[0] : args);
          const result = handler(...args);
          if (result && typeof result.then === 'function') {
            result.catch((error) => reportRuntimeError(`Socket event ${event}`, error));
          }
        } catch (error) {
          reportRuntimeError(`Socket event ${event}`, error);
        }
      };

      wrappedHandlers[event] = wrappedHandler;
      socket.on(event, wrappedHandler);
    });

    handlersRef.current = wrappedHandlers;

    return () => {
      Object.entries(wrappedHandlers).forEach(([event, handler]) => {
        socket.off(event, handler);
      });
    };
  }, [socket, events]);
};

export const useEmitWithLogging = (socket) => {
  if (!socket) return null;

  return (event, data) => {
    logger.socket('➡️', event, data);
    socket.emit(event, data);
  };
};

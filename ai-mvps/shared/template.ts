import editorial from './mark-editorial.svg';
import interactive from './mark-interactive.svg';

export function template(headers: Pick<Headers, 'get'>) {
  return headers.get('x-lab-template') === 'interactive'
    ? { name: 'interactive', icon: interactive.src }
    : { name: 'editorial', icon: editorial.src };
}

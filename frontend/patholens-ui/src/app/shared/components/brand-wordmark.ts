import { Component } from '@angular/core';

@Component({
  selector: 'app-brand-wordmark',
  template: 'Patho<span>Lens</span>',
  styles: `
    :host {
      display: inline-block;
      color: #edf3f9;
      font-weight: 800;
      letter-spacing: -0.055em;
      line-height: 1;
      white-space: nowrap;
    }

    span {
      color: #19cbe4;
    }
  `,
})
export class BrandWordmark {}

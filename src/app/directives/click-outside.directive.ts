import { Directive, ElementRef, EventEmitter, Injectable, NgZone, OnDestroy, Output } from '@angular/core';

@Directive({
  selector: '[appClickOutside]'
})
export class ClickOutsideDirective implements OnDestroy {
  @Output() clickOutside = new EventEmitter<MouseEvent>();

  private handler = (event: MouseEvent) => this.onDocumentClick(event);

  constructor(private elementRef: ElementRef, private ngZone: NgZone) {
    // attach listener outside Angular to reduce change detection overhead
    this.ngZone.runOutsideAngular(() => {
      // Listen in bubbling phase so inner element click handlers execute first.
      document.addEventListener('click', this.handler, false);
    });
  }

  private onDocumentClick(event: MouseEvent) {
    const el = this.elementRef.nativeElement as HTMLElement;
    if (!el) return;
    // capture target synchronously because event object may be reused
    const target = event.target as Node;

    // Defer the contains() check to the next tick so Angular has a chance
    // to update the DOM (e.g. when a click toggles a dropdown that is
    // rendered by Angular after the click handler). This prevents the
    // directive from closing freshly-opened menus due to a timing race.
    setTimeout(() => {
      if (!el.contains(target)) {
        // run inside angular to allow binding reactions
        this.ngZone.run(() => this.clickOutside.emit(event));
      }
    }, 0);
  }

  ngOnDestroy(): void {
    document.removeEventListener('click', this.handler, false);
  }
}

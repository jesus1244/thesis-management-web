import { Injectable } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { Location } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class NavigationService {
  private history: string[] = [];

  constructor(private router: Router, private location: Location) {
    this.router.events.subscribe((event: any) => {
      if (event instanceof NavigationEnd) {
        this.history.push(event.urlAfterRedirects || event.url);
        // keep history size reasonable
        if (this.history.length > 50) this.history.shift();
      }
    });
  }

  public getHistory(): string[] {
    return this.history.slice();
  }

  public goBack(defaultUrl: string = '/') {
    // pop current
    this.history.pop();
    const previous = this.history.pop();
    if (previous) {
      this.router.navigateByUrl(previous);
    } else {
      // fallback to browser back or default
      this.location.back();
      // as a last resort, navigate to default
      // setTimeout(() => this.router.navigateByUrl(defaultUrl), 200);
    }
  }
}

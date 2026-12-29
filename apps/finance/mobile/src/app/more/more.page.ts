import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

/** Links to the less used parts of the app. */
@Component({
  selector: 'app-more',
  imports: [IonicModule, RouterLink],
  templateUrl: 'more.page.html',
})
export class MorePage {}

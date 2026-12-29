import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CurrencyPickerComponent } from './currency-picker.component';

/** Gives the tests access to what the template uses. */
interface Picker {
  value(): string;
  isOpen(): boolean;
  query: { (): string; set(value: string): void };
  results(): { code: string }[];
  open(): void;
  choose(code: string): void;
}

describe('CurrencyPickerComponent', () => {
  let fixture: ComponentFixture<CurrencyPickerComponent>;
  let picker: Picker;

  beforeEach(() => {
    TestBed.overrideTemplate(CurrencyPickerComponent, '');
    fixture = TestBed.createComponent(CurrencyPickerComponent);
    fixture.componentRef.setInput('value', 'EUR');
    picker = fixture.componentInstance as unknown as Picker;
  });

  it('returns the chosen currency and closes', () => {
    picker.open();
    picker.query.set('dominican');
    expect(picker.results().map(({ code }) => code)).toEqual(['DOP']);

    picker.choose('DOP');

    expect(picker.value()).toBe('DOP');
    expect(picker.isOpen()).toBe(false);
  });

  it('starts a new search each time it opens', () => {
    picker.query.set('euro');
    picker.open();

    expect(picker.query()).toBe('');
  });
});

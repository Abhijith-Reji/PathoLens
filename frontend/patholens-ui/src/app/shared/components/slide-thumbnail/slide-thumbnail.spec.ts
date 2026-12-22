import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SlideThumbnail } from './slide-thumbnail';

describe('SlideThumbnail', () => {
  let component: SlideThumbnail;
  let fixture: ComponentFixture<SlideThumbnail>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SlideThumbnail],
    }).compileComponents();

    fixture = TestBed.createComponent(SlideThumbnail);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

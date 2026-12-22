import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SlideViewerPage } from './slide-viewer-page';

describe('SlideViewerPage', () => {
  let component: SlideViewerPage;
  let fixture: ComponentFixture<SlideViewerPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SlideViewerPage],
    }).compileComponents();

    fixture = TestBed.createComponent(SlideViewerPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

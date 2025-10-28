import { TestBed } from '@angular/core/testing';

import { Octoparse } from './octoparse';

describe('Octoparse', () => {
  let service: Octoparse;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Octoparse);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

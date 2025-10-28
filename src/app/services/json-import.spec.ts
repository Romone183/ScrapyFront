import { TestBed } from '@angular/core/testing';

import { JsonImport } from './json-import';

describe('JsonImport', () => {
  let service: JsonImport;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(JsonImport);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

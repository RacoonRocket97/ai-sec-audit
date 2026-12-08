const { parsePagination, buildMeta, likePattern } = require('../../src/utils/pagination');

describe('pagination utils', () => {
  it('uses defaults when nothing is given', () => {
    expect(parsePagination({})).toEqual({ page: 1, limit: 10, offset: 0 });
  });

  it('calculates the offset', () => {
    expect(parsePagination({ page: '3', limit: '20' })).toEqual({ page: 3, limit: 20, offset: 40 });
  });

  it('caps limit at 50 and page at minimum 1', () => {
    expect(parsePagination({ page: '-2', limit: '500' })).toEqual({ page: 1, limit: 50, offset: 0 });
  });

  it('builds meta with total pages (at least 1)', () => {
    expect(buildMeta({ page: 1, limit: 10 }, 42)).toEqual({ page: 1, limit: 10, total: 42, totalPages: 5 });
    expect(buildMeta({ page: 1, limit: 10 }, 0).totalPages).toBe(1);
  });

  it('escapes LIKE wildcards in search text', () => {
    expect(likePattern('50%_off')).toBe('%50\\%\\_off%');
  });
});

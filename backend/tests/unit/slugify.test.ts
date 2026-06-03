import { slugify, generateSlug } from '../../src/shared/utils/slugify';

describe('Slugify Utils', () => {
  describe('slugify', () => {
    it('should convert text to slug', () => {
      expect(slugify('Hello World')).toBe('hello-world');
    });

    it('should remove special characters', () => {
      expect(slugify('Task Manager & Workforce!')).toBe('task-manager-workforce');
    });

    it('should handle multiple spaces and underscores', () => {
      expect(slugify('  multiple   spaces_and__underscores  ')).toBe(
        'multiple-spaces-and-underscores',
      );
    });
  });

  describe('generateSlug', () => {
    it('should append suffix when provided', () => {
      expect(generateSlug('Acme Corp', 'abc123')).toBe('acme-corp-abc123');
    });
  });
});

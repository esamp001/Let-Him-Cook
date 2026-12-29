import assert from 'node:assert/strict';
import test from 'node:test';
import { canViewRecipe, getStatusAfterPhotoChange } from '../src/back-end-helpers/community-moderation.helpers.js';
import { isJpegPhoto } from '../src/back-end-helpers/recipe-photo.helpers.js';
import { recipePhotoLinkRequestSchema } from '../src/modules/community/community.schemas.js';
import type { CommunityRecipeRow } from '../src/modules/community/interfaces/CommunityRecipeRow.js';

const isAllowedLink = (photoUrl: string) => recipePhotoLinkRequestSchema.safeParse({ photoUrl }).success;

test('only https photo links are accepted', () => {
  assert.equal(isAllowedLink('https://example.com/sinigang.jpg'), true);
  assert.equal(isAllowedLink('http://example.com/sinigang.jpg'), false);
  assert.equal(isAllowedLink('javascript:alert(1)'), false);
  assert.equal(isAllowedLink('data:image/png;base64,AAAA'), false);
  assert.equal(isAllowedLink(''), false);
});

test('an upload must contain JPEG data', () => {
  assert.equal(isJpegPhoto(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), true);
  assert.equal(isJpegPhoto(Buffer.from('<svg onload="alert(1)">')), false);
  assert.equal(isJpegPhoto(Buffer.alloc(0)), false);
  assert.equal(isJpegPhoto({}), false);
});

test('a new photo sends only a published recipe back for review', () => {
  assert.equal(getStatusAfterPhotoChange('published'), 'pending_review');
  assert.equal(getStatusAfterPhotoChange('private'), 'private');
  assert.equal(getStatusAfterPhotoChange('needs_review'), 'needs_review');
});

test('an unpublished recipe is visible only to its owner and admins', () => {
  const recipe = { author_user_id: 'owner', status: 'private' } as CommunityRecipeRow;
  const viewer = { id: 'other', name: 'Other', email: 'other@example.com', emailVerified: true, role: 'user' as const };

  assert.equal(canViewRecipe(recipe, undefined), false);
  assert.equal(canViewRecipe(recipe, viewer), false);
  assert.equal(canViewRecipe(recipe, { ...viewer, id: 'owner' }), true);
  assert.equal(canViewRecipe(recipe, { ...viewer, role: 'admin' }), true);
  assert.equal(canViewRecipe({ ...recipe, status: 'published' }, undefined), true);
  assert.equal(canViewRecipe({ ...recipe, author_user_id: null }, undefined), false);
});

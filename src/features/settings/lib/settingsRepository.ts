import { db } from '@/db/db'
import { PROFILE_ID, SETTINGS_ID } from '@/db/seed'
import { updateWithUndo, type Undo } from '@/db/undo'
import type { Profile, Settings } from '@/domain/model'

export const updateSettings = (
  patch: Partial<Pick<Settings, 'monthStartDay' | 'weekStart'>>,
): Promise<Undo> => updateWithUndo<Settings>(db.settings, SETTINGS_ID, patch)

/** avatar를 undefined로 넘기면 사진을 지운다. */
export const updateProfile = (
  patch: Pick<Profile, 'name' | 'avatar'>,
): Promise<Undo> => updateWithUndo<Profile>(db.profiles, PROFILE_ID, patch)

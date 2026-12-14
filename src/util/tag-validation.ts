export const MAX_EMAIL_TAGS = 5;
export const OWNER_PREFIX = 'owner:';
export const MAX_TAGS_JSON = 1024;

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function isEmailTag(tag: string): boolean {
  return EMAIL_RE.test(tag.trim());
}

export function isOwnerTag(tag: string): boolean {
  return tag.trim().startsWith(OWNER_PREFIX);
}

export function ownerAddress(tag: string): string {
  return tag.trim().slice(OWNER_PREFIX.length).trim();
}

export function partitionTags(tags: string[] | undefined): {
  owners: string[];
  freeform: string[];
} {
  const owners: string[] = [];
  const freeform: string[] = [];
  (tags ?? []).forEach(tag => {
    if (isOwnerTag(tag)) {
      owners.push(ownerAddress(tag));
    } else {
      freeform.push(tag);
    }
  });
  return { owners, freeform };
}

export type TagFieldError = 'blank' | 'format' | 'duplicate';
export type TagListError = 'required' | 'max' | 'length' | null;

export function emailTagErrors(
  tags: string[] | undefined,
  required: boolean
): {
  list: TagListError;
  owners: { [index: number]: TagFieldError };
  freeform: { [index: number]: TagFieldError };
} {
  const { owners, freeform } = partitionTags(tags);
  const ownerFields: { [index: number]: TagFieldError } = {};
  const freeformFields: { [index: number]: TagFieldError } = {};
  const seen = new Set<string>();

  owners.forEach((email, idx) => {
    if (!email) {
      ownerFields[idx] = 'blank';
      return;
    }
    if (!isEmailTag(email)) {
      ownerFields[idx] = 'format';
      return;
    }
    if (seen.has(email)) {
      ownerFields[idx] = 'duplicate';
      return;
    }
    seen.add(email);
  });

  freeform.forEach((tag, idx) => {
    if (!tag.trim()) {
      freeformFields[idx] = 'blank';
    }
  });

  const stored = [
    ...owners.filter(email => email).map(email => `${OWNER_PREFIX}${email.trim()}`),
    ...freeform.map(tag => tag.trim()).filter(tag => tag)
  ];
  let list: TagListError = null;
  if (owners.length > MAX_EMAIL_TAGS) {
    list = 'max';
  } else if (JSON.stringify(stored).length > MAX_TAGS_JSON) {
    list = 'length';
  } else if (required && seen.size < 1) {
    list = 'required';
  }

  return { list, owners: ownerFields, freeform: freeformFields };
}

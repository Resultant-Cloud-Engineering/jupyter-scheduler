import React, { ChangeEvent, useEffect } from 'react';

import { FormHelperText, FormLabel, Stack, TextField } from '@mui/material';

import { Cluster } from './components/cluster';
import { AddButton, DeleteButton } from './components/icon-buttons';
import { useTranslator } from './hooks';
import { JobsView } from './model';
import { Scheduler } from './tokens';
import { LabeledValue } from './components/labeled-value';
import {
  emailTagErrors,
  isOwnerTag,
  MAX_EMAIL_TAGS,
  OWNER_PREFIX,
  ownerAddress,
  partitionTags,
  TagFieldError,
  TagListError
} from './util/tag-validation';

function tagsAreEditable(jobsView: JobsView): boolean {
  return (
    jobsView === JobsView.CreateForm || jobsView === JobsView.EditJobDefinition
  );
}

function tagsAreRequired(props: Scheduler.IAdvancedOptionsProps): boolean {
  if (props.jobsView === JobsView.EditJobDefinition) {
    return true;
  }
  if (props.jobsView === JobsView.CreateForm) {
    return props.model.createType === 'JobDefinition';
  }
  return false;
}

const AdvancedOptions = (
  props: Scheduler.IAdvancedOptionsProps
): JSX.Element => {
  const formPrefix = 'jp-create-job-advanced-';

  const trans = useTranslator('jupyterlab');
  const editable = tagsAreEditable(props.jobsView);
  const required = tagsAreRequired(props);
  const createType =
    props.jobsView === JobsView.CreateForm ? props.model.createType : undefined;

  const ownerMessage = (error: TagFieldError): string => {
    if (error === 'blank') {
      return trans.__('Enter an email address');
    }
    if (error === 'duplicate') {
      return trans.__('This owner email is already listed');
    }
    return trans.__('Enter a valid email address');
  };

  const listMessage = (error: TagListError): string => {
    if (error === 'required') {
      return trans.__('At least one owner email tag is required');
    }
    if (error === 'max') {
      return trans.__('At most 5 owner email tags are allowed');
    }
    if (error === 'length') {
      return trans.__('Email tag list exceeds 1024 characters');
    }
    return '';
  };

  useEffect(() => {
    if (!editable) {
      return;
    }

    const result = emailTagErrors(props.model.tags, required);
    const next: Scheduler.ErrorsType = {};
    const summary = listMessage(result.list);
    if (summary) {
      next.tags = summary;
    }
    Object.entries(result.owners).forEach(([idx, error]) => {
      next[`owner-${idx}`] = ownerMessage(error);
    });
    Object.entries(result.freeform).forEach(([idx, error]) => {
      next[`tag-${idx}`] = trans.__('A tag cannot be blank');
    });
    props.handleErrorsChange(next);
  }, [props.model.tags, props.jobsView, createType]);

  const updateTags = (tags: string[]) => {
    if (props.jobsView === JobsView.CreateForm) {
      props.handleModelChange({
        ...props.model,
        tags
      });
    } else if (props.jobsView === JobsView.EditJobDefinition) {
      props.handleModelChange({
        ...props.model,
        tags
      });
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (props.jobsView !== JobsView.CreateForm) {
      return;
    }

    props.handleModelChange({
      ...props.model,
      [e.target.name]: e.target.value
    });
  };

  const tags = props.model.tags ?? [];
  const { owners, freeform } = partitionTags(tags);
  const ownerFields = owners.length > 0 ? owners : [''];

  const composeTags = (nextOwners: string[], nextFreeform: string[]) => {
    updateTags([
      ...nextOwners.map(email => `${OWNER_PREFIX}${email.trim()}`),
      ...nextFreeform
    ]);
  };

  const handleOwnerChange = (idx: number, value: string) => {
    if (!editable) {
      return;
    }
    const next = [...ownerFields];
    next[idx] = value;
    composeTags(next, freeform);
  };

  const addOwner = () => {
    if (!editable || ownerFields.length >= MAX_EMAIL_TAGS) {
      return;
    }
    composeTags([...ownerFields, ''], freeform);
  };

  const deleteOwner = (idx: number) => {
    if (!editable) {
      return;
    }
    const next = [...ownerFields];
    next.splice(idx, 1);
    composeTags(next, freeform);
  };

  const handleFreeformChange = (idx: number, value: string) => {
    if (!editable) {
      return;
    }
    const next = [...freeform];
    next[idx] = value;
    composeTags(owners, next);
  };

  const addFreeform = () => {
    if (!editable) {
      return;
    }
    composeTags(owners, [...freeform, '']);
  };

  const deleteFreeform = (idx: number) => {
    if (!editable) {
      return;
    }
    const next = [...freeform];
    next.splice(idx, 1);
    composeTags(owners, next);
  };

  const createTags = () => {
    return (
      <Stack spacing={2}>
        <FormLabel component="legend">{trans.__('Owners')}</FormLabel>
        {ownerFields.map((email, idx) => (
          <Cluster key={`owner-${idx}`} justifyContent="flex-start">
            <TextField
              label={trans.__('Owner %1', idx + 1)}
              id={`${formPrefix}owner-${idx}`}
              name={`owner-${idx}`}
              value={email}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                handleOwnerChange(idx, event.target.value)
              }
              error={!!props.errors[`owner-${idx}`]}
              helperText={props.errors[`owner-${idx}`] ?? ''}
            />
            <DeleteButton
              onClick={() => {
                deleteOwner(idx);
                return false;
              }}
              title={trans.__('Delete owner %1', idx + 1)}
              addedStyle={{ marginTop: '4px' }}
            />
          </Cluster>
        ))}
        {ownerFields.length < MAX_EMAIL_TAGS && (
          <Cluster justifyContent="flex-start">
            <AddButton
              onClick={() => {
                addOwner();
                return false;
              }}
              title={trans.__('Add owner')}
            />
          </Cluster>
        )}
        <FormLabel component="legend">{trans.__('Other tags')}</FormLabel>
        {freeform.map((tag, idx) => (
          <Cluster key={`tag-${idx}`} justifyContent="flex-start">
            <TextField
              label={trans.__('Tag %1', idx + 1)}
              id={`${formPrefix}tag-${idx}`}
              name={`tag-${idx}`}
              value={tag}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                handleFreeformChange(idx, event.target.value)
              }
              error={!!props.errors[`tag-${idx}`]}
              helperText={props.errors[`tag-${idx}`] ?? ''}
            />
            <DeleteButton
              onClick={() => {
                deleteFreeform(idx);
                return false;
              }}
              title={trans.__('Delete tag %1', idx + 1)}
              addedStyle={{ marginTop: '4px' }}
            />
          </Cluster>
        ))}
        <Cluster justifyContent="flex-start">
          <AddButton
            onClick={() => {
              addFreeform();
              return false;
            }}
            title={trans.__('Add new tag')}
          />
        </Cluster>
      </Stack>
    );
  };

  const showTags = () => {
    if (!props.model.tags || props.model.tags.length === 0) {
      return (
        <Stack spacing={2}>
          <p>
            <em>{trans.__('No tags')}</em>
          </p>
        </Stack>
      );
    }

    return (
      <Stack spacing={2}>
        {tags.map((tag, idx) => (
          <LabeledValue
            key={`${tag}-${idx}`}
            label={
              isOwnerTag(tag) ? trans.__('Owner') : trans.__('Tag')
            }
            id={`${formPrefix}tag-${idx}`}
            name={`tag-${idx}`}
            value={isOwnerTag(tag) ? `${OWNER_PREFIX}${ownerAddress(tag)}` : tag}
          />
        ))}
      </Stack>
    );
  };

  const tagsDisplay: JSX.Element | null = editable ? createTags() : showTags();

  const idemTokenLabel = trans.__('Idempotency token');
  const idemTokenName = 'idempotencyToken';
  const idemTokenId = `${formPrefix}${idemTokenName}`;
  const helperText = trans.__(
    'An owner email is required, up to 5. Other tags are optional.'
  );

  return (
    <Stack spacing={4}>
      {props.jobsView === JobsView.JobDetail && (
        <LabeledValue
          label={idemTokenLabel}
          value={props.model.idempotencyToken}
          id={`${formPrefix}idempotencyToken`}
          name={idemTokenName}
        />
      )}
      {props.jobsView === JobsView.CreateForm &&
        props.model.createType === 'Job' && (
          <TextField
            label={idemTokenLabel}
            variant="outlined"
            onChange={handleInputChange}
            value={props.model.idempotencyToken}
            id={idemTokenId}
            name={idemTokenName}
          />
        )}
      <FormLabel component="legend">{trans.__('Tags')}</FormLabel>
      {editable && <FormHelperText>{helperText}</FormHelperText>}
      {editable && props.errors.tags && (
        <FormHelperText error>{props.errors.tags}</FormHelperText>
      )}
      {tagsDisplay}
    </Stack>
  );
};

export default AdvancedOptions;

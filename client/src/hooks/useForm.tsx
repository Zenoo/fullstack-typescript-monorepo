import {
  useForm as useReactHookForm,
  type FieldValues,
  type Path,
  type RegisterOptions,
  type UseFormProps,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';

export default function useForm<FormData extends FieldValues>(
  namespace?: string | null,
  props?: UseFormProps<FormData>,
) {
  const { t } = useTranslation(namespace || undefined);
  const form = useReactHookForm<FormData>(props);

  function register<Name extends Path<FormData>>(
    name: Name,
    type = 'text',
    options?: RegisterOptions<FormData, Name>,
    customErrors?: Record<string, string>,
  ) {
    let rules = options;

    if (type === 'number') {
      rules = {
        ...options,
        pattern: undefined,
        valueAsDate: false,
        valueAsNumber: true,
      };
    } else if (type === 'email' && !options?.pattern) {
      rules = {
        ...options,
        valueAsDate: false,
        valueAsNumber: false,
        pattern: {
          value: /^\S+@\S+\.\S+$/,
          message: t('common:email.valid'),
        },
      };
    }

    const { ref: inputRef, ...field } = form.register(name, rules);
    const { error } = form.getFieldState(name, form.formState);

    const bindings = {
      ...field,
      inputRef,
    };

    if (type === 'checkbox') {
      return bindings;
    }

    if (type === 'select') {
      return {
        ...bindings,
        label: t(name),
        error: Boolean(error),
      };
    }

    function getErrorMessage() {
      if (!error) {
        return '';
      }

      if (error.message || customErrors?.[error.type]) {
        return error.message || customErrors?.[error.type];
      }

      switch (error.type) {
        case 'required':
          return t('common:input.required');
        case 'min':
          return t('common:number.min', { number: rules?.min });
        case 'max':
          return t('common:number.max', { number: rules?.max });
        case 'minLength':
          return t('common:input.min', { number: rules?.minLength });
        case 'maxLength':
          return t('common:input.max', { number: rules?.maxLength });
        case 'pattern':
          return t('common:input.match', { match: rules?.pattern });
        case 'mustMatch':
          return t('common:mustMatch');
        default:
          return '';
      }
    }

    return {
      ...bindings,
      error: Boolean(error),
      helperText: getErrorMessage(),
      type,
      label: t(name),
    };
  }

  return {
    ...form,
    register,
  };
}

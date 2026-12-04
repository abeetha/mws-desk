import {
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  type SelectProps,
} from '@mui/material';
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form';

export interface SelectOption<TValue extends string = string> {
  value: TValue;
  label: string;
}

interface FormSelectFieldProps<TFieldValues extends FieldValues, TValue extends string = string>
  extends Omit<SelectProps, 'name' | 'value' | 'onChange' | 'error'> {
  name: FieldPath<TFieldValues>;
  control: Control<TFieldValues>;
  label: string;
  options: readonly SelectOption<TValue>[];
  helperText?: string;
}

export function FormSelectField<TFieldValues extends FieldValues, TValue extends string = string>({
  name,
  control,
  label,
  options,
  helperText,
  disabled,
  size = 'medium',
  ...selectProps
}: FormSelectFieldProps<TFieldValues, TValue>) {
  const labelId = `${String(name)}-select-label`;

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <FormControl fullWidth error={Boolean(fieldState.error)} disabled={disabled} size={size}>
          <InputLabel id={labelId}>{label}</InputLabel>
          <Select
            {...selectProps}
            {...field}
            labelId={labelId}
            label={label}
            value={field.value ?? ''}
          >
            {options.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
          {fieldState.error?.message || helperText ? (
            <FormHelperText>{fieldState.error?.message ?? helperText}</FormHelperText>
          ) : null}
        </FormControl>
      )}
    />
  );
}

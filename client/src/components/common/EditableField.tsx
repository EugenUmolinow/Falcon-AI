import { useState, useRef, useEffect } from 'react';
import { Box, Typography, Input, IconButton, Stack } from '@mui/joy';
import EditIcon from '@mui/icons-material/Edit';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';

interface EditableFieldProps {
  label: string;
  value: string | number | null | undefined;
  onSave: (newValue: string) => Promise<void>;
  type?: 'text' | 'number' | 'date' | 'phone';
  placeholder?: string;
  disabled?: boolean;
}

export default function EditableField({
  label,
  value,
  onSave,
  type = 'text',
  placeholder,
  disabled = false,
}: EditableFieldProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [isHovered, setIsHovered] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleEdit = () => {
    setEditValue(value?.toString() || '');
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditValue('');
  };

  const handleSave = async () => {
    // Normalize values for comparison: convert to string or empty string
    const normalizedEditValue = editValue.trim();
    const normalizedCurrentValue = (value ?? '').toString();
    
    if (normalizedEditValue === normalizedCurrentValue) {
      handleCancel();
      return;
    }

    setIsSaving(true);
    try {
      await onSave(editValue);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const displayValue = value || <span style={{ color: 'var(--joy-palette-text-tertiary)' }}>Not set</span>;

  if (disabled) {
    return (
      <Box>
        <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
          {label}
        </Typography>
        <Typography level="body-md">{displayValue}</Typography>
      </Box>
    );
  }

  return (
    <Box
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      sx={{ position: 'relative' }}
    >
      <Typography level="body-sm" sx={{ color: 'text.tertiary', mb: 0.5 }}>
        {label}
      </Typography>

      {isEditing ? (
        <Stack direction="row" spacing={1} alignItems="center">
          <Input
            slotProps={{ input: { ref: inputRef } }}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            type={type}
            placeholder={placeholder}
            disabled={isSaving}
            size="sm"
            sx={{ flex: 1 }}
            data-testid={`input-edit-${label.toLowerCase().replace(/\s+/g, '-')}`}
          />
          <IconButton
            size="sm"
            color="success"
            onClick={handleSave}
            disabled={isSaving}
            data-testid="button-save-field"
          >
            <CheckIcon />
          </IconButton>
          <IconButton
            size="sm"
            color="neutral"
            onClick={handleCancel}
            disabled={isSaving}
            data-testid="button-cancel-field"
          >
            <CloseIcon />
          </IconButton>
        </Stack>
      ) : (
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography level="body-md" sx={{ flex: 1 }}>
            {displayValue}
          </Typography>
          {isHovered && (
            <IconButton
              size="sm"
              variant="plain"
              color="neutral"
              onClick={handleEdit}
              data-testid="button-edit-field"
            >
              <EditIcon sx={{ fontSize: 18 }} />
            </IconButton>
          )}
        </Stack>
      )}
    </Box>
  );
}

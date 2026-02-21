import { useState } from 'react';
import { Box, Typography, IconButton, Textarea, Stack, Tooltip } from '@mui/joy';
import EditIcon from '@mui/icons-material/Edit';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface BrokerNotesEditorProps {
  brokerId: number;
  initialNotes?: string | null;
  brokerName?: string;
}

export default function BrokerNotesEditor({ brokerId, initialNotes, brokerName }: BrokerNotesEditorProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [notes, setNotes] = useState(initialNotes || '');
  const { toast } = useToast();

  const updateNotesMutation = useMutation({
    mutationFn: async (newNotes: string) => {
      await apiRequest('PATCH', `/api/brokers/${brokerId}`, { notes: newNotes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/offers'] });
      queryClient.invalidateQueries({ queryKey: ['/api/brokers'] });
      toast({
        title: 'Success',
        description: 'Broker notes updated successfully',
      });
      setIsEditing(false);
    },
    onError: (error: Error) => {
      console.error('Failed to update broker notes:', error);
      toast({
        title: 'Error',
        description: 'Failed to update broker notes',
        variant: 'destructive',
      });
    },
  });

  const handleSave = () => {
    updateNotesMutation.mutate(notes);
  };

  const handleCancel = () => {
    setNotes(initialNotes || '');
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <Box sx={{ my: 0.5 }}>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add notes about this broker..."
          size="sm"
          minRows={2}
          maxRows={4}
          sx={{ fontSize: '0.75rem', mb: 0.5 }}
          data-testid={`textarea-broker-notes-${brokerId}`}
          autoFocus
        />
        <Stack direction="row" spacing={0.5}>
          <IconButton
            size="sm"
            color="success"
            variant="soft"
            onClick={handleSave}
            disabled={updateNotesMutation.isPending}
            data-testid={`button-save-notes-${brokerId}`}
          >
            <CheckIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <IconButton
            size="sm"
            color="neutral"
            variant="soft"
            onClick={handleCancel}
            disabled={updateNotesMutation.isPending}
            data-testid={`button-cancel-notes-${brokerId}`}
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5, mt: 0.5 }}>
      {notes ? (
        <Typography
          level="body-xs"
          sx={{ 
            color: 'text.secondary',
            fontStyle: 'italic',
            flex: 1,
            wordBreak: 'break-word'
          }}
          data-testid={`text-broker-notes-${brokerId}`}
        >
          📝 {notes}
        </Typography>
      ) : (
        <Typography
          level="body-xs"
          sx={{ 
            color: 'text.tertiary',
            fontStyle: 'italic',
            flex: 1
          }}
        >
          No notes
        </Typography>
      )}
      <Tooltip title="Edit notes" size="sm">
        <IconButton
          size="sm"
          variant="plain"
          color="neutral"
          onClick={() => setIsEditing(true)}
          data-testid={`button-edit-notes-${brokerId}`}
          sx={{ minHeight: 0, minWidth: 0, p: 0.25 }}
        >
          <EditIcon sx={{ fontSize: 14 }} />
        </IconButton>
      </Tooltip>
    </Box>
  );
}

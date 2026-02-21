import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { Box, Button, Stack, Typography, Chip } from '@mui/joy';
import 'react-quill/dist/quill.snow.css';

// Lazy load ReactQuill to avoid SSR issues
import ReactQuill from 'react-quill';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  height?: number;
  showVariables?: boolean;
}

const TEMPLATE_VARIABLES = [
  { key: '{{brokerPrice}}', label: 'Broker Price', description: 'Bid price for broker' },
  { key: '{{dims}}', label: 'Dimensions', description: 'Cargo dimensions/description' },
  { key: '{{miles}}', label: 'Distance', description: 'Miles from unit to pickup' },
  { key: '{{eta}}', label: 'ETA', description: 'Estimated time of arrival' },
];

export default function RichTextEditor({ 
  value, 
  onChange, 
  placeholder = 'Enter text...', 
  height = 300,
  showVariables = true 
}: RichTextEditorProps) {
  const quillRef = useRef<ReactQuill>(null);

  const modules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'font': [] }],
      [{ 'align': [] }],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['link', 'image'],
      ['clean']
    ],
  };

  const formats = [
    'header',
    'bold', 'italic', 'underline', 'strike',
    'color', 'background',
    'font',
    'align',
    'list', 'bullet',
    'link', 'image'
  ];

  const insertVariable = (variable: string) => {
    const quill = quillRef.current?.getEditor();
    if (quill) {
      const range = quill.getSelection();
      const position = range ? range.index : quill.getLength();
      quill.insertText(position, variable);
      quill.setSelection(position + variable.length, 0);
    }
  };

  return (
    <Box>
      {showVariables && (
        <Box sx={{ mb: 2 }}>
          <Typography level="body-sm" sx={{ mb: 1, color: 'text.secondary' }}>
            Insert template variables:
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            {TEMPLATE_VARIABLES.map((variable) => (
              <Chip
                key={variable.key}
                size="sm"
                variant="outlined"
                color="primary"
                onClick={() => insertVariable(variable.key)}
                sx={{ cursor: 'pointer' }}
                data-testid={`chip-variable-${variable.key.replace(/[{}]/g, '')}`}
              >
                {variable.label}
              </Chip>
            ))}
          </Stack>
        </Box>
      )}
      
      <Box 
        sx={{ 
          '& .ql-container': { 
            height: `${height}px`,
            fontSize: '14px',
          },
          '& .ql-editor': {
            minHeight: `${height}px`,
          },
          '& .quill': {
            bgcolor: 'background.surface',
            borderRadius: 'sm',
          }
        }}
      >
        <ReactQuill
          ref={quillRef}
          theme="snow"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          modules={modules}
          formats={formats}
        />
      </Box>

      <Typography level="body-xs" sx={{ mt: 1, color: 'text.tertiary' }}>
        {value.length} / 5000 characters
      </Typography>
    </Box>
  );
}

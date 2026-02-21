import { useState, useRef, useEffect } from 'react';
import { Box, Stack, Typography, Input, IconButton, Card, Avatar, Chip, Button, Modal, ModalDialog, ModalClose, Divider } from '@mui/joy';
import SendIcon from '@mui/icons-material/Send';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import AddIcon from '@mui/icons-material/Add';
import EmailIcon from '@mui/icons-material/Email';

interface MessageAttachment {
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
}

interface Message {
  id: string;
  sender: 'user' | 'other';
  senderName: string;
  text: string;
  timestamp: Date;
  attachments?: MessageAttachment[];
}

interface ChatBoxProps {
  recipientName: string;
  recipientRole: string;
  brokerContactName?: string;
  brokerCompany?: string;
  brokerEmail?: string;
  messages: Message[];
  onSendMessage?: (text: string, files?: File[]) => void;
}

export default function ChatBox({ 
  recipientName, 
  recipientRole, 
  brokerContactName,
  brokerCompany,
  brokerEmail,
  messages,
  onSendMessage 
}: ChatBoxProps) {
  const [inputValue, setInputValue] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [additionalEmails, setAdditionalEmails] = useState<string[]>([]);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (!inputValue.trim() && selectedFiles.length === 0) return;
    
    if (onSendMessage) {
      onSendMessage(inputValue, selectedFiles.length > 0 ? selectedFiles : undefined);
    }
    setInputValue('');
    setSelectedFiles([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setSelectedFiles(prev => [...prev, ...Array.from(files)]);
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDownloadAttachment = (messageId: string, fileName: string) => {
    const downloadUrl = `/api/broker-messages/${messageId}/attachments/download?fileName=${encodeURIComponent(fileName)}`;
    window.open(downloadUrl, '_blank');
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleAddEmail = () => {
    if (newEmail.trim() && newEmail.includes('@')) {
      setAdditionalEmails(prev => [...prev, newEmail.trim()]);
      setNewEmail('');
    }
  };

  const handleRemoveEmail = (index: number) => {
    setAdditionalEmails(prev => prev.filter((_, i) => i !== index));
  };

  // Format message text - strip HTML and handle line breaks
  const formatMessageText = (text: string) => {
    let cleanText = text;
    
    // Check if text contains HTML tags
    if (/<[^>]+>/.test(text)) {
      try {
        // Use DOMParser to properly extract text from HTML
        const parser = new DOMParser();
        const doc = parser.parseFromString(text, 'text/html');
        
        // Remove script and style elements completely
        doc.querySelectorAll('script, style').forEach(el => el.remove());
        
        // Get text content (automatically decodes HTML entities)
        cleanText = doc.body.textContent || doc.body.innerText || '';
      } catch (e) {
        // Fallback: manual HTML tag removal
        cleanText = text.replace(/<[^>]*>/g, '');
      }
    }
    
    // Decode any remaining HTML entities
    cleanText = cleanText
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'");
    
    // Advanced cleanup: remove excessive whitespace while preserving structure
    cleanText = cleanText
      // Replace multiple spaces with single space
      .replace(/ {2,}/g, ' ')
      // Replace multiple newlines with double newline (paragraph separator)
      .replace(/\n{3,}/g, '\n\n')
      // Split into lines for processing
      .split('\n')
      // Trim each line
      .map(line => line.trim())
      // Filter out empty lines
      .filter(line => line.length > 0)
      // Rejoin with single newlines
      .join('\n')
      // Replace common patterns that look bad
      .replace(/:\s*\n/g, ': ')  // "Label:\n Value" → "Label: Value"
      .replace(/\n-\s*/g, '\n• '); // "- item" → "• item" for better bullet points
    
    // Handle line breaks for display
    const lines = cleanText.split('\n');
    return lines.map((line, i) => (
      <span key={i}>
        {line}
        {i < lines.length - 1 && <br />}
      </span>
    ));
  };

  return (
    <Stack spacing={2} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Chat Header */}
      <Box sx={{ pb: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stack spacing={1}>
          {/* First row: Avatar + Contact Name + Add Email Button */}
          <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
            <Stack direction="row" spacing={2} alignItems="center" sx={{ flex: 1 }}>
              <Avatar sx={{ bgcolor: 'primary.solidBg' }}>
                {brokerContactName?.charAt(0).toUpperCase() || recipientName.charAt(0).toUpperCase()}
              </Avatar>
              <Typography level="body-md" sx={{ color: 'text.tertiary' }}>
                {brokerContactName || recipientName}
              </Typography>
            </Stack>
            <Button
              variant="outlined"
              color="neutral"
              size="sm"
              startDecorator={<AddIcon />}
              onClick={() => setShowEmailModal(true)}
              data-testid="button-add-email"
            >
              Add Email {additionalEmails.length > 0 && `(${additionalEmails.length})`}
            </Button>
          </Stack>
          
          {/* Second row: Company Name */}
          {brokerCompany && (
            <Typography level="title-md" fontWeight="bold" sx={{ pl: 7 }}>
              {brokerCompany}
            </Typography>
          )}
          
          {/* Third row: Email */}
          {brokerEmail && (
            <Typography level="body-sm" sx={{ color: 'text.secondary', pl: 7 }}>
              {brokerEmail}
            </Typography>
          )}
        </Stack>
      </Box>

      {/* Messages Area */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          px: 2,
          py: 1,
          bgcolor: 'background.level1',
          borderRadius: 'md',
          minHeight: 400,
          maxHeight: 500,
        }}
      >
        <Stack spacing={2}>
          {messages.length === 0 ? (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 300,
              }}
            >
              <Typography level="body-md" sx={{ color: 'text.tertiary' }}>
                No messages yet. Start a conversation!
              </Typography>
            </Box>
          ) : (
            messages.map((message) => (
              <Box
                key={message.id}
                sx={{
                  display: 'flex',
                  justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                <Card
                  variant={message.sender === 'user' ? 'solid' : 'outlined'}
                  color={message.sender === 'user' ? 'primary' : 'neutral'}
                  sx={{
                    maxWidth: '70%',
                    py: 1,
                    px: 2,
                  }}
                >
                  <Stack spacing={0.5}>
                    <Typography
                      level="body-xs"
                      sx={{
                        color: message.sender === 'user' ? 'primary.100' : 'text.tertiary',
                        fontWeight: 'bold',
                      }}
                    >
                      {message.senderName}
                    </Typography>
                    <Typography
                      level="body-md"
                      sx={{
                        color: message.sender === 'user' ? 'common.white' : 'text.primary',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      }}
                    >
                      {formatMessageText(message.text)}
                    </Typography>
                    
                    {/* Attachments */}
                    {message.attachments && message.attachments.length > 0 && (
                      <Stack spacing={0.5} sx={{ mt: 1 }}>
                        {message.attachments.map((attachment, idx) => (
                          <Box
                            key={idx}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1,
                              p: 0.75,
                              bgcolor: message.sender === 'user' 
                                ? 'rgba(255, 255, 255, 0.15)' 
                                : 'background.level2',
                              borderRadius: 'sm',
                            }}
                          >
                            <InsertDriveFileIcon 
                              sx={{ 
                                fontSize: '1.1rem',
                                color: message.sender === 'user' ? 'common.white' : 'text.secondary'
                              }} 
                            />
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography
                                level="body-xs"
                                sx={{
                                  color: message.sender === 'user' ? 'common.white' : 'text.primary',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {attachment.fileName}
                              </Typography>
                              <Typography
                                level="body-xs"
                                sx={{
                                  color: message.sender === 'user' ? 'primary.100' : 'text.tertiary',
                                }}
                              >
                                {formatFileSize(attachment.fileSize)}
                              </Typography>
                            </Box>
                            <IconButton
                              size="sm"
                              variant="plain"
                              onClick={() => handleDownloadAttachment(message.id, attachment.fileName)}
                              sx={{
                                color: message.sender === 'user' ? 'common.white' : 'text.primary',
                              }}
                              data-testid={`button-download-attachment-${idx}`}
                            >
                              <DownloadIcon sx={{ fontSize: '1rem' }} />
                            </IconButton>
                          </Box>
                        ))}
                      </Stack>
                    )}

                    <Typography
                      level="body-xs"
                      sx={{
                        color: message.sender === 'user' ? 'primary.100' : 'text.tertiary',
                        textAlign: 'right',
                      }}
                    >
                      {message.timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Typography>
                  </Stack>
                </Card>
              </Box>
            ))
          )}
          <div ref={messagesEndRef} />
        </Stack>
      </Box>

      {/* Input Area */}
      <Stack spacing={1}>
        {/* File Preview */}
        {selectedFiles.length > 0 && (
          <Stack spacing={0.5}>
            {selectedFiles.map((file, index) => (
              <Box
                key={index}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  p: 1,
                  bgcolor: 'background.level2',
                  borderRadius: 'sm',
                }}
              >
                <InsertDriveFileIcon sx={{ fontSize: '1.2rem', color: 'text.secondary' }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    level="body-sm"
                    sx={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {file.name}
                  </Typography>
                  <Typography level="body-xs" sx={{ color: 'text.tertiary' }}>
                    {formatFileSize(file.size)}
                  </Typography>
                </Box>
                <IconButton
                  size="sm"
                  variant="plain"
                  onClick={() => handleRemoveFile(index)}
                  data-testid={`button-remove-file-${index}`}
                >
                  <CloseIcon sx={{ fontSize: '1rem' }} />
                </IconButton>
              </Box>
            ))}
          </Stack>
        )}

        <Stack direction="row" spacing={1}>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileSelect}
            style={{ display: 'none' }}
            accept="*/*"
            data-testid="input-file-hidden"
          />
          <IconButton
            variant="outlined"
            color="neutral"
            onClick={() => fileInputRef.current?.click()}
            size="lg"
            data-testid="button-attach-file"
          >
            <AttachFileIcon />
          </IconButton>
          <Input
            placeholder="Type your message..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            sx={{ flex: 1 }}
            size="lg"
            data-testid="input-chat-message"
          />
          <IconButton
            color="primary"
            onClick={handleSend}
            disabled={!inputValue.trim() && selectedFiles.length === 0}
            size="lg"
            data-testid="button-send-message"
          >
            <SendIcon />
          </IconButton>
        </Stack>
      </Stack>

      {/* Additional Emails Modal */}
      <Modal open={showEmailModal} onClose={() => setShowEmailModal(false)}>
        <ModalDialog sx={{ minWidth: 400 }}>
          <ModalClose />
          <Typography level="h4" sx={{ mb: 2 }}>
            Additional Email Recipients (CC)
          </Typography>
          <Typography level="body-sm" sx={{ mb: 2, color: 'text.tertiary' }}>
            Add additional email addresses to CC in broker communications
          </Typography>
          
          <Divider sx={{ my: 2 }} />
          
          {/* Email List */}
          <Stack spacing={1} sx={{ mb: 2, maxHeight: 200, overflowY: 'auto' }}>
            {additionalEmails.length === 0 ? (
              <Typography level="body-sm" sx={{ color: 'text.tertiary', textAlign: 'center', py: 2 }}>
                No additional emails added yet
              </Typography>
            ) : (
              additionalEmails.map((email, index) => (
                <Box
                  key={index}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    p: 1,
                    bgcolor: 'background.level1',
                    borderRadius: 'sm',
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <EmailIcon sx={{ fontSize: '1.2rem', color: 'text.secondary' }} />
                    <Typography level="body-sm">{email}</Typography>
                  </Stack>
                  <IconButton
                    size="sm"
                    variant="plain"
                    color="danger"
                    onClick={() => handleRemoveEmail(index)}
                    data-testid={`button-remove-email-${index}`}
                  >
                    <CloseIcon sx={{ fontSize: '1rem' }} />
                  </IconButton>
                </Box>
              ))
            )}
          </Stack>
          
          <Divider sx={{ my: 2 }} />
          
          {/* Add Email Input */}
          <Stack direction="row" spacing={1}>
            <Input
              placeholder="email@example.com"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddEmail();
                }
              }}
              sx={{ flex: 1 }}
              data-testid="input-new-email"
            />
            <Button
              onClick={handleAddEmail}
              disabled={!newEmail.trim() || !newEmail.includes('@')}
              data-testid="button-add-email-confirm"
            >
              Add
            </Button>
          </Stack>
          
          <Typography level="body-xs" sx={{ mt: 1, color: 'text.tertiary' }}>
            Note: This is UI only - emails are not actually sent to CC addresses yet
          </Typography>
        </ModalDialog>
      </Modal>
    </Stack>
  );
}

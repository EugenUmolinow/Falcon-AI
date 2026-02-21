import { useState, useEffect } from 'react';
import { Input } from '@mui/joy';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';

interface SearchBarProps {
  placeholder?: string;
  onSearch: (value: string) => void;
  debounceMs?: number;
}

export default function SearchBar({ 
  placeholder = 'Search...', 
  onSearch,
  debounceMs = 300 
}: SearchBarProps) {
  const [value, setValue] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(value);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [value, debounceMs, onSearch]);

  return (
    <Input
      data-testid="input-search"
      placeholder={placeholder}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      startDecorator={<SearchRoundedIcon />}
      sx={{
        width: { xs: '100%', sm: '320px' },
      }}
    />
  );
}

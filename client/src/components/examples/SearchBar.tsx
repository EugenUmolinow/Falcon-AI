import { useState } from 'react';
import SearchBar from '../common/SearchBar';
import { Box, Typography } from '@mui/joy';

export default function SearchBarExample() {
  const [searchValue, setSearchValue] = useState('');

  return (
    <Box>
      <SearchBar 
        placeholder="Поиск заказов..." 
        onSearch={(value) => {
          setSearchValue(value);
          console.log('Searching for:', value);
        }}
      />
      {searchValue && (
        <Typography level="body-sm" sx={{ mt: 2, color: 'text.secondary' }}>
          Результаты поиска для: "{searchValue}"
        </Typography>
      )}
    </Box>
  );
}

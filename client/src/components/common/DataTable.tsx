import { useState } from 'react';
import { Box, Table, Sheet, IconButton, Typography, Stack } from '@mui/joy';
import KeyboardArrowUpRoundedIcon from '@mui/icons-material/KeyboardArrowUpRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import KeyboardArrowLeftRoundedIcon from '@mui/icons-material/KeyboardArrowLeftRounded';
import KeyboardArrowRightRoundedIcon from '@mui/icons-material/KeyboardArrowRightRounded';
import { TableColumn, PaginationInfo } from '@/types';

interface DataTableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  pagination?: PaginationInfo;
  onPageChange?: (page: number) => void;
  onSort?: (key: string, direction: 'asc' | 'desc') => void;
  loading?: boolean;
}

export default function DataTable<T extends { id: string | number }>({
  columns,
  data,
  pagination,
  onPageChange,
  onSort,
  loading = false,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const handleSort = (key: string) => {
    const newDirection = sortKey === key && sortDirection === 'asc' ? 'desc' : 'asc';
    setSortKey(key);
    setSortDirection(newDirection);
    onSort?.(key, newDirection);
  };

  const totalPages = pagination ? Math.ceil(pagination.total / pagination.pageSize) : 1;
  const currentPage = pagination?.page || 1;

  return (
    <Box>
      <Sheet
        variant="outlined"
        sx={{
          borderRadius: 'md',
          overflow: 'auto',
        }}
      >
        <Table
          stickyHeader
          hoverRow
          sx={{
            '& thead th': {
              bgcolor: 'background.surface',
              borderBottom: '1px solid',
              borderColor: 'divider',
            },
          }}
        >
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={String(column.key)}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      cursor: column.sortable ? 'pointer' : 'default',
                    }}
                    onClick={() => column.sortable && handleSort(String(column.key))}
                  >
                    <Typography level="body-sm" fontWeight="lg">
                      {column.label}
                    </Typography>
                    {column.sortable && sortKey === column.key && (
                      sortDirection === 'asc' ? 
                        <KeyboardArrowUpRoundedIcon fontSize="small" /> : 
                        <KeyboardArrowDownRoundedIcon fontSize="small" />
                    )}
                  </Box>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                {columns.map((column) => (
                  <td key={String(column.key)}>
                    {column.render
                      ? column.render((row as any)[column.key], row)
                      : String((row as any)[column.key] || '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </Table>
      </Sheet>

      {pagination && (
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mt: 2, px: 1 }}
        >
          <Typography level="body-sm" sx={{ color: 'text.secondary' }}>
            Показано {(currentPage - 1) * pagination.pageSize + 1}-
            {Math.min(currentPage * pagination.pageSize, pagination.total)} из {pagination.total}
          </Typography>
          <Stack direction="row" spacing={1}>
            <IconButton
              data-testid="button-prev-page"
              size="sm"
              variant="outlined"
              disabled={currentPage === 1}
              onClick={() => onPageChange?.(currentPage - 1)}
            >
              <KeyboardArrowLeftRoundedIcon />
            </IconButton>
            <IconButton
              data-testid="button-next-page"
              size="sm"
              variant="outlined"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange?.(currentPage + 1)}
            >
              <KeyboardArrowRightRoundedIcon />
            </IconButton>
          </Stack>
        </Stack>
      )}
    </Box>
  );
}

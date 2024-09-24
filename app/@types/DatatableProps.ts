import {
	ColumnDef,
	Row
} from '@tanstack/react-table';


export interface ActionButtonProps {
  title: string;
  action: any
}

export interface ButtonTableProps {
  data: ActionButtonProps[]
  index: number
}


interface RowSelectionProps {
  value?: Row<any>
}

interface ColumnProps {
  accessorKey: string
  header?: string | (() => void)
  title?: string
}

export type DataTableColumn = ColumnDef<any> & ColumnProps

export interface DataProps {
  data: any,
  columns: DataTableColumn[],
  onDoubleClickRow?: (row: Row<any>) => void,
  botaoOpcoes?: ButtonTableProps,
  selectVisibleColumns?: boolean,
  searchColumns?: boolean,
  onClickRow?: (row: Row<any>) => void,
  rowSelectionOptions?: RowSelectionProps,
  paginate?: boolean,
  isSelected?: boolean
  ordering?: boolean,
  handleCheckbox?: (row: Row<any>, value: boolean) => void,
}

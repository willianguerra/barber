import { RxChevronDown } from 'react-icons/rx';
import {
	ColumnFiltersState,
	Row,
	SortingState,
	VisibilityState,
	flexRender,
	getCoreRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	useReactTable
} from '@tanstack/react-table';

import { Button } from '@/app/_components/ui/button';
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/app/_components/ui/dropdown-menu';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/app/_components/ui/table';
import { useEffect, useState } from 'react';
import { FaCaretDown } from 'react-icons/fa';
import { Label } from '@/app/_components/ui/label';
import classNames from 'classnames';
import { FaArrowUp, FaArrowDown } from 'react-icons/fa6';
import { DataTableColumn, DataProps } from '@/app/@types/DatatableProps';
import { DataTablePagination } from './pagination';
import { Checkbox } from '@/app/_components/ui/checkbox';
import { Input } from '@/app/_components/ui/input';
import { CheckedState } from '@radix-ui/react-checkbox';


export function DataTable({ data,
	columns,
	onDoubleClickRow,
	botaoOpcoes,
	selectVisibleColumns = true,
	handleCheckbox,
	searchColumns = true,
	isSelected,
	onClickRow,
	rowSelectionOptions,
	paginate = true,
	ordering = true }: DataProps) {
	const [dados, setDados] = useState(data);
	const [searchText, setSearchText] = useState('');
	const [sorting, setSorting] = useState<SortingState>(columns && columns[0] ? [{ id: columns[0].accessorKey, desc: false }] : []);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
	const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
	const [rowSelection, setRowSelection] = useState({});
	const [columnsSelection, setColumnsSelection] = useState<DataTableColumn[]>(columns);

	const columnCheckBox = {
		id: 'select',
		header: ({ table }: any) => (
			<Checkbox
				checked={
					table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
				}
				onCheckedChange={(value: any) => table.toggleAllPageRowsSelected(!!value)}
				aria-label="Selecionar todos"
			/>
		),
		cell: ({ row }: any) => (
			<Checkbox
				checked={row.getIsSelected()}
				onCheckedChange={(value: any) => handleChangeCheckbox(row, value)}
				aria-label="Selecionar linha"
			/>
		),
		enableSorting: false,
		enableHiding: false,
	} as DataTableColumn;

	function handleChangeCheckbox(row: Row<any>, value: CheckedState) {
		row.toggleSelected(!!value);
		if (handleCheckbox) {
			handleCheckbox(row, !!value);
		}
	}


	const modifiedColumns: DataTableColumn[] = setSortColumnsToTrue(columnsSelection);

	const table = useReactTable({
		data: dados,
		columns: modifiedColumns,
		onSortingChange: setSorting,
		onColumnFiltersChange: setColumnFilters,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		onColumnVisibilityChange: setColumnVisibility,
		enableMultiRowSelection: false,
		onRowSelectionChange: setRowSelection,
		state: {
			sorting,
			columnFilters,
			columnVisibility,
			rowSelection,
		},
	});

	function setSortColumnsToTrue(columnArray: DataTableColumn[]): DataTableColumn[] {

		if (ordering) {
			const modifiedColumns = columnArray.map(
				(columnDef: DataTableColumn) => ({
					...columnDef,
					header: ({ column }: any) => {
						const isSorted = sorting.find(e => e.id === column.id);
						return (
							<Button
								variant="ghost"
								className="items-center justify-start p-0 text-table-title w-full text-sm h-full"
								onClick={() => {
									column.toggleSorting(column.getIsSorted() === 'asc');
								}}
							>
								{(columnDef.title && columnDef.title !== '') ? columnDef.title : columnDef.accessorKey}
								<div className="flex w-4 ml-auto mr-2">
									<FaArrowUp className={classNames({
										'text-table-disabled': (isSorted && isSorted.desc) || !isSorted,
										'text-table-title': isSorted && !isSorted.desc
									})} />
									<FaArrowDown className={classNames({
										'text-table-disabled': (isSorted && !isSorted.desc) || !isSorted,
										'text-table-title': isSorted && isSorted.desc
									})} />
								</div>
							</Button>
						);
					}
				})
			) as DataTableColumn[];
			return modifiedColumns;
		} else {
			const modifiedColumns = columnArray.map(
				(columnDef: DataTableColumn) => ({
					...columnDef,
					header: columnDef.title || columnDef.header || columnDef.accessorKey
				})
			) as DataTableColumn[];
			return modifiedColumns;
		}

	}

	function handleClickRow(row: Row<any>) {
		if (onClickRow) {
			onClickRow(row);
		}
	}

	function handleChangeSearch(text: string) {
		if (text == '') {
			setDados(data);
			setSearchText(text);
			return;
		}

		setSearchText(text);
		const results = data.filter((teste: any) => {
			const valor = JSON.stringify(teste).toUpperCase();
			return valor.indexOf(text.toUpperCase()) > 0;
		});

		setDados(results);
	}

	function handlePageClick(index: number) {
		table.setPageIndex(index);
	}

	useEffect(() => {
		setDados(data);

		if (isSelected) {
			setColumnsSelection([columnCheckBox, ...columns]);
		}
	}, [data]);

	return (
		<div className="w-full">
			{(selectVisibleColumns || searchColumns) ? (
				<div className="flex items-center justify-end py-4 gap-2 flex-wrap">
					{selectVisibleColumns ?
						(<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button className="rounded-sm" variant="outline">
                  Colunas <RxChevronDown className="ml-2 h-4 w-4" />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								{table
									.getAllColumns()
									.filter((column) => column.getCanHide())
									.map((column) => {
										return (
											<DropdownMenuCheckboxItem
												key={column.id}
												className="capitalize"
												checked={column.getIsVisible()}
												onCheckedChange={(value) =>
													column.toggleVisibility(!!value)
												}
											>
												{column.id}
											</DropdownMenuCheckboxItem>
										);
									})}
							</DropdownMenuContent>
						</DropdownMenu>)
						: <></>
					}
					{searchColumns ?
						(
							<div className="flex items-center gap-2">
								<Label className="text-sm text-foreground">Pesquisar</Label>
								<Input
									id="dataTableSearchInput"
									value={searchText}
									onChange={(e) => handleChangeSearch(e.target.value)}
									className="w-48 h-8"
								/>
							</div>
						) : <></>}
				</div>
			) : <></>}
			<div className="">
				<Table>
					<TableHeader className="bg-table-head border-t-[1px]">
						{table.getHeaderGroups().map((headerGroup) => (
							<TableRow key={headerGroup.id} className="hover:bg-table-head">
								{headerGroup.headers.map((header) => {
									return (
										<TableHead key={header.id} className="whitespace-nowrap text-table-title p-0 pl-1 h-8">
											{header.isPlaceholder
												? null
												: flexRender(
													header.column.columnDef.header,
													header.getContext()
												)}
										</TableHead>
									);
								})}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{table.getRowModel().rows?.length ? (
							table.getRowModel().rows.map((row) => (
								<TableRow
									key={row.id}
									data-state={row.getIsSelected() && 'selected'}
									onDoubleClick={onDoubleClickRow ? () => onDoubleClickRow(row) : () => { }}
									onClick={() => { handleClickRow(row); }}
									className={classNames({
										'bg-tableRow-selected hover:bg-tableRow-selected': rowSelectionOptions && rowSelectionOptions.value && rowSelectionOptions.value.id == row.id && (row.original.corLinha == null && row.original.corLinha == ''),
										[row.original.corLinha ? row.original.corLinha + '' : '']: true,
										'h-6': true
									})}
								>
									{row.getVisibleCells().map((cell) => {
										if (botaoOpcoes && cell.column.id === 'opcao') {
											return (
												<TableCell className="p-1" key={cell.id}>
													<DropdownMenu>
														<DropdownMenuTrigger asChild>
															<Button
																variant="destructive"
															>
                                Opções
																<FaCaretDown />
															</Button>
														</DropdownMenuTrigger>
														<DropdownMenuContent className="ml-12">
															{botaoOpcoes.data.map((item) => (
																<DropdownMenuItem
																	key={item.title}
																	onClick={() => {
																		item.action(row);
																	}}
																>
																	{item.title}
																</DropdownMenuItem>
															))}
														</DropdownMenuContent>
													</DropdownMenu>
												</TableCell>
											);
										}
										return (
											<TableCell className="p-1" key={cell.id}>
												{flexRender(
													cell.column.columnDef.cell,
													cell.getContext()
												)}
											</TableCell>
										);
									})}
								</TableRow>
							))
						) : (
							<TableRow>
								<TableCell
									colSpan={columns.length}
									className="h-24 text-center"
								>
                  Nenhum registro encontrado.
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>
			<div className="flex items-center justify-end space-x-2 py-4 flex-wrap gap-2">
				<div className="flex-1 text-sm text-foreground">
					{table.getFilteredRowModel().rows.length} Registros encontrados.
				</div>
				<div className="space-x-2 flex flex-wrap justify-end">
					{paginate && <DataTablePagination table={table} handlePageClick={handlePageClick} />}
				</div>
			</div>
		</div >
	);
}


import classNames from 'classnames';
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/app/_components/ui/pagination';
import { useState } from 'react';
import { Table } from '@tanstack/react-table';

export interface DataTablePaginationProps {
  table: Table<any>
  handlePageClick: (index: number) => void
}

export function DataTablePagination({
	table,
	handlePageClick
}: DataTablePaginationProps) {
	const [pageIndex, setPageIndex] = useState<number>(0);

	function handlePageChange(index: number) {
		setPageIndex(index);

		if (handlePageClick) {
			handlePageClick(index);
		}
	}

	function PreviousButton() {
		return (
			<PaginationItem key="previous">
				<PaginationPrevious className={classNames({
					'h-full w-auto border-r rounded-none rounded-l-sm min-w-8 border-border-foreground text-primary text-sm': true,
					'hover:border-r hover:rounded-l-sm hover:bg-paginationSelected-background hover:border-border-foreground hover:text-paginationSelected-text transtition duration-100': true,
					'pointer-events-none text-muted-foreground': pageIndex === 0
				})} size={'default'} onClick={() => { handlePageChange(pageIndex - 1); }} />
			</PaginationItem>
		);
	}

	function FirstPageAndEllipsis() {
		if (table.getPageCount() > 7) {
			if (pageIndex >= 4) {
				return (
					<>
						<PaginationItem key="first-page">
							<PaginationLink className={classNames({
								'h-full w-auto border-r rounded-none min-w-8 border-border-foreground text-primary text-sm': true,
								'hover:border-r hover:bg-paginationSelected-background hover:border-border-foreground hover:text-paginationSelected-text transtition duration-100': true
							})} size={'default'} onClick={(() => { handlePageChange(0); })}>{1}</PaginationLink>
						</PaginationItem>
						<PaginationItem key="ellipsis2" className="h-full">
							<PaginationEllipsis className={classNames({
								'h-full flex items-end w-auto border-r rounded-none min-w-8 border-border-foreground pointer-events-none pb-1 text-muted-foreground': true
							})} />
						</PaginationItem>
					</>
				);
			}
		}
	}

	function VisiblePages() {
		if (table.getPageCount() <= 7) {
			return (Array.from({ length: table.getPageCount() }, (_, index) => index + 1).map((e) => {
				return (
					<PaginationItem key={e}>
						<PaginationLink className={classNames({
							'h-full w-auto border-r rounded-none min-w-8 border-border-foreground text-primary text-sm': true,

							'hover:border-r hover:bg-paginationSelected-background hover:border-border-foreground hover:text-paginationSelected-text transtition duration-100': true,
							'bg-paginationSelected-background text-paginationSelected-text': e === pageIndex + 1
						})} size={'default'} onClick={(() => { handlePageChange(e - 1); })}>{e}</PaginationLink>
					</PaginationItem>
				);
			})
			);
		}

		if (table.getPageCount() > 7) {
			const totalAndCurrentPageDifference = table.getPageCount() - (pageIndex + 1);
			return (
				Array.from({ length: table.getPageCount() }, (_, index) => index + 1).map((e) => {
					if (totalAndCurrentPageDifference >= 4) {
						if (pageIndex < 4) {
							if (e <= 5) {
								return (
									<PaginationItem key={e}>
										<PaginationLink className={classNames({
											'h-full w-auto border-r rounded-none min-w-8 border-border-foreground text-primary text-sm': true,
											'hover:border-r hover:bg-paginationSelected-background hover:border-border-foreground hover:text-paginationSelected-text transtition duration-100': true,
											'bg-paginationSelected-background text-paginationSelected-text': e === pageIndex + 1
										})} size={'default'} onClick={(() => { handlePageChange(e - 1); })}>{e}</PaginationLink>
									</PaginationItem>
								);
							}
						} else if (pageIndex >= 4) {
							if (e >= pageIndex && e <= pageIndex + 2) {
								return (
									<PaginationItem key={e}>
										<PaginationLink className={classNames({
											'h-full w-auto border-r rounded-none min-w-8 border-border-foreground text-primary text-sm': true,
											'hover:border-r hover:bg-paginationSelected-background hover:border-border-foreground hover:text-paginationSelected-text transtition duration-100': true,
											'bg-paginationSelected-background text-paginationSelected-text': e === pageIndex + 1
										})} size={'default'} onClick={(() => { handlePageChange(e - 1); })}>{e}</PaginationLink>
									</PaginationItem>
								);
							}
						}
					} else if (totalAndCurrentPageDifference < 4) {
						if (e > (table.getPageCount() - 5)) {
							return (
								<PaginationItem key={e}>
									<PaginationLink className={classNames({
										'h-full w-auto border-r rounded-none min-w-8 border-border-foreground text-primary text-sm': true,
										'hover:border-r hover:bg-paginationSelected-background hover:border-border-foreground hover:text-paginationSelected-text transtition duration-100': true,
										'bg-paginationSelected-background text-paginationSelected-text': e === pageIndex + 1
									})} size={'default'} onClick={(() => { handlePageChange(e - 1); })}>{e}</PaginationLink>
								</PaginationItem>
							);
						}
					}
				})
			);
		}
	}

	function EllipsisAndLastPage() {
		if (table.getPageCount() > 7) {
			const totalAndCurrentPageDifference = table.getPageCount() - (pageIndex + 1);
			if (totalAndCurrentPageDifference >= 4) {
				return (
					<>
						<PaginationItem key="ellipsis2" className="h-full">
							<PaginationEllipsis className={classNames({
								'h-full flex items-end border-r rounded-none min-w-8 border-border-foreground pointer-events-none pb-1 w-auto text-muted-foreground': true
							})} />
						</PaginationItem>
						<PaginationItem key="last-page">
							<PaginationLink className={classNames({
								'h-full w-auto border-r rounded-none min-w-8 border-border-foreground text-primary text-sm': true,
								'hover:border-r hover:bg-paginationSelected-background hover:border-border-foreground hover:text-paginationSelected-text transtition duration-100': true
							})} size={'default'} onClick={(() => { handlePageChange(table.getPageCount() - 1); })}>{table.getPageCount()}</PaginationLink>
						</PaginationItem>
					</>
				);
			}
		}
	}

	function NextButton() {
		return (
			<PaginationItem key="next">
				<PaginationNext className={classNames({
					'h-full w-auto rounded-none rounded-r-sm min-w-8 border-border-foreground text-primary text-sm': true,
					'hover:bg-paginationSelected-background hover:border-border-foreground hover:text-paginationSelected-text transtition duration-100': true,
					'pointer-events-none text-muted-foreground': pageIndex === table.getPageCount() - 1
				})} size={'default'} onClick={() => { handlePageChange(pageIndex + 1); }} />
			</PaginationItem>
		);
	}

	return table.getPageCount() > 0 ? (
		<Pagination>
			<PaginationContent className="bg-paginationSelected-foreground max-h-9 border rounded border-solid border-border-foreground">
				<PreviousButton />
				<FirstPageAndEllipsis />
				<VisiblePages />
				<EllipsisAndLastPage />
				<NextButton />
			</PaginationContent>
		</Pagination>
	) : '';
}
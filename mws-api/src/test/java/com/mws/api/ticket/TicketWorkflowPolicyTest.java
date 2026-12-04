package com.mws.api.ticket;

import com.mws.api.common.exception.InvalidTicketTransitionException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TicketWorkflowPolicyTest {

    private final TicketWorkflowPolicy policy = new TicketWorkflowPolicy();

    @ParameterizedTest
    @CsvSource({
            "OPEN, ASSIGNED",
            "ASSIGNED, IN_PROGRESS",
            "IN_PROGRESS, RESOLVED",
            "RESOLVED, CLOSED"
    })
    void allowsValidLinearWorkflowTransitions(TicketStatus from, TicketStatus to) {
        assertThat(policy.canTransition(from, to)).isTrue();
        assertThatCode(() -> policy.validateTransition(from, to)).doesNotThrowAnyException();
    }

    @ParameterizedTest
    @CsvSource({
            "OPEN, OPEN",
            "OPEN, IN_PROGRESS",
            "OPEN, RESOLVED",
            "OPEN, CLOSED",
            "ASSIGNED, OPEN",
            "ASSIGNED, ASSIGNED",
            "ASSIGNED, RESOLVED",
            "ASSIGNED, CLOSED",
            "IN_PROGRESS, OPEN",
            "IN_PROGRESS, ASSIGNED",
            "IN_PROGRESS, IN_PROGRESS",
            "IN_PROGRESS, CLOSED",
            "RESOLVED, OPEN",
            "RESOLVED, ASSIGNED",
            "RESOLVED, IN_PROGRESS",
            "RESOLVED, RESOLVED",
            "CLOSED, OPEN",
            "CLOSED, ASSIGNED",
            "CLOSED, IN_PROGRESS",
            "CLOSED, RESOLVED",
            "CLOSED, CLOSED"
    })
    void rejectsInvalidSkippingAndReopeningTransitions(TicketStatus from, TicketStatus to) {
        assertThat(policy.canTransition(from, to)).isFalse();
        assertThatThrownBy(() -> policy.validateTransition(from, to))
                .isInstanceOf(InvalidTicketTransitionException.class)
                .hasMessageContaining(from.name())
                .hasMessageContaining(to.name());
    }

    @Test
    void enforcesAssignableAndPriorityMutableStates() {
        assertThat(policy.isAssignable(TicketStatus.OPEN)).isTrue();
        assertThat(policy.isAssignable(TicketStatus.ASSIGNED)).isTrue();
        assertThat(policy.isAssignable(TicketStatus.IN_PROGRESS)).isTrue();
        assertThat(policy.isAssignable(TicketStatus.RESOLVED)).isFalse();
        assertThat(policy.isAssignable(TicketStatus.CLOSED)).isFalse();

        assertThat(policy.isPriorityMutable(TicketStatus.OPEN)).isTrue();
        assertThat(policy.isPriorityMutable(TicketStatus.ASSIGNED)).isTrue();
        assertThat(policy.isPriorityMutable(TicketStatus.IN_PROGRESS)).isTrue();
        assertThat(policy.isPriorityMutable(TicketStatus.RESOLVED)).isTrue();
        assertThat(policy.isPriorityMutable(TicketStatus.CLOSED)).isFalse();
    }
}


undefined4 kairo_unity_util_StreamUtil__Read(int *param_1,undefined4 param_2,int param_3)

{
  int iVar1;
  undefined4 uVar2;
  undefined4 uVar3;
  int local_8;
  
  if (param_3 == -1) {
    return 0;
  }
  local_8 = 0;
  if (0 < param_3) {
    do {
      if (param_1 == (int *)0x0) {
                    /* WARNING: Subroutine does not return */
        thunk_FUN_10148f80();
      }
      iVar1 = (**(code **)(*param_1 + 0x114))
                        (param_1,param_2,0,param_3 - local_8,*(undefined4 *)(*param_1 + 0x118));
      if (iVar1 < 0) {
        if (param_3 <= local_8) {
          return param_2;
        }
        uVar2 = FUN_1010aec0(&DAT_110f098c,5);
        uVar2 = il2cpp_array_new_specific(uVar2);
        FUN_100028d0(uVar2);
        uVar3 = FUN_1010aec0(&DAT_110fd3b0);
        FUN_100025d0(uVar2,uVar3);
        uVar3 = FUN_1010aec0(&DAT_110fd3b0);
        FUN_10002bb0(0,uVar3);
        uVar3 = System_Int32__ToString(&param_3,0);
        FUN_100028d0(uVar2);
        FUN_100025d0(uVar2,uVar3);
        FUN_10002bb0(1,uVar3);
        FUN_100028d0(uVar2);
        uVar3 = FUN_1010aec0(&DAT_11103364);
        FUN_100025d0(uVar2,uVar3);
        uVar3 = FUN_1010aec0(&DAT_11103364);
        FUN_10002bb0(2,uVar3);
        uVar3 = System_Int32__ToString(&local_8,0);
        FUN_100028d0(uVar2);
        FUN_100025d0(uVar2,uVar3);
        FUN_10002bb0(3,uVar3);
        FUN_100028d0(uVar2);
        uVar3 = FUN_1010aec0(&DAT_11103154);
        FUN_100025d0(uVar2,uVar3);
        uVar3 = FUN_1010aec0(&DAT_11103154);
        FUN_10002bb0(4,uVar3);
        uVar2 = System_String__Concat(uVar2,0);
        uVar3 = FUN_1010aec0(&DAT_110f5668);
        uVar3 = FUN_1010b010(uVar3);
        FUN_100028d0(uVar3);
        java_io_EOFException___ctor(uVar3,uVar2,0);
        uVar2 = FUN_1010aec0(&DAT_110fc99c);
                    /* WARNING: Subroutine does not return */
        FUN_1010b020(uVar3,uVar2);
      }
      local_8 = local_8 + iVar1;
    } while (local_8 < param_3);
  }
  return param_2;
}

